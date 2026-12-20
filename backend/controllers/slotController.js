const jwt = require('jsonwebtoken');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');
const Center = require('../models/Center');
const { Service, SESSION_MODES } = require('../models/Service');
const ensureUpcomingSlots = require('../utils/ensureUpcomingSlots');
const {
  BOOKING_CUTOFF_MINUTES,
  isValidDateStr,
  isValidTimeStr,
  isSlotBookable,
  getFutureSlotCondition,
} = require('../validators/inputValidators');

const getSlots = async (req, res, next) => {
  try {
    const { serviceId, sessionMode, centerId, date, includeInactive } = req.query;
    const filter = {};

    if (serviceId) filter.service = serviceId;
    if (sessionMode && SESSION_MODES.includes(sessionMode)) filter.sessionMode = sessionMode;
    if (centerId) filter.center = centerId;
    if (date) filter.date = date;
    if (includeInactive !== 'true') filter.isActive = true;

    const slots = await Slot.find(filter)
      .populate('service', 'name category price duration availableModes isActive')
      .populate('center', 'name city pinCode')
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({ success: true, count: slots.length, slots });
  } catch (error) {
    next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const { serviceId, sessionMode, centerId, date } = req.query;
    await ensureUpcomingSlots(serviceId || null, 5);

    const futureCondition = getFutureSlotCondition(0);
    const filter = {
      isActive: true,
      ...(date ? { $and: [{ date }, futureCondition] } : futureCondition),
    };

    if (serviceId) filter.service = serviceId;
    if (sessionMode && SESSION_MODES.includes(sessionMode)) filter.sessionMode = sessionMode;
    if (sessionMode === 'CENTER' && centerId) filter.center = centerId;

    let bookedSlotIds = new Set();
    const token =
      req.cookies?.elderwell_token ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : null);

    if (token && process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userBookings = await Booking.find({
          user: decoded.id,
          bookingStatus: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] },
        }).select('slot');
        bookedSlotIds = new Set(userBookings.map((b) => b.slot.toString()));
      } catch {
        // ignore invalid/expired token
      }
    }

    const slots = await Slot.find(filter)
      .populate('service', 'name category price duration availableModes isActive')
      .populate('center', 'name address city pinCode isActive')
      .sort({ date: 1, startTime: 1 });

    const enrichedSlots = slots
      .filter((s) => {
        if (!s.service || !s.service.isActive) return false;
        if (s.sessionMode === 'CENTER' && (!s.center || !s.center.isActive)) return false;
        return true;
      })
      .map((s) => {
        const remainingSpots = Math.max(0, s.capacity - s.bookedCount);
        const isFull = remainingSpots === 0;
        const isWithinCutoff = !isSlotBookable(s.date, s.startTime, BOOKING_CUTOFF_MINUTES);
        const isAlreadyBooked = bookedSlotIds.has(s._id.toString());
        const isBookable = !isFull && !isWithinCutoff && !isAlreadyBooked;

        let statusLabel = 'Available';
        if (isAlreadyBooked) statusLabel = 'Already Booked';
        else if (isFull) statusLabel = 'Full';
        else if (isWithinCutoff) statusLabel = `Booking Closed (<${BOOKING_CUTOFF_MINUTES}m)`;

        return {
          ...s.toObject(),
          remainingSpots,
          isFull,
          isWithinCutoff,
          isAlreadyBooked,
          isBookable,
          statusLabel,
        };
      });

    res.status(200).json({
      success: true,
      count: enrichedSlots.length,
      cutoffMinutes: BOOKING_CUTOFF_MINUTES,
      slots: enrichedSlots,
    });
  } catch (error) {
    next(error);
  }
};

const createSlot = async (req, res, next) => {
  try {
    const { serviceId, sessionMode = 'ONLINE', centerId, date, startTime, endTime, capacity } =
      req.body;

    if (!serviceId || !date || !startTime || !endTime || !capacity) {
      res.status(400);
      return next(new Error('Service, date, start time, end time, and capacity are required'));
    }

    const mode = String(sessionMode).toUpperCase().trim();
    if (!SESSION_MODES.includes(mode)) {
      res.status(400);
      return next(new Error('Invalid session mode. Use HOME, CENTER, or ONLINE.'));
    }

    if (!isValidDateStr(date) || !isValidTimeStr(startTime) || !isValidTimeStr(endTime)) {
      res.status(400);
      return next(new Error('Invalid date or time format'));
    }

    if (startTime >= endTime) {
      res.status(400);
      return next(new Error('End time must be later than start time'));
    }

    if (!isSlotBookable(date, startTime, 0)) {
      res.status(400);
      return next(new Error('Cannot create an appointment slot in the past'));
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      res.status(404);
      return next(new Error('Selected service does not exist'));
    }

    if (!service.availableModes.includes(mode)) {
      res.status(400);
      return next(
        new Error(`${mode} mode is not enabled on "${service.name}". Update service modes first.`)
      );
    }

    let resolvedCenter = null;
    if (mode === 'CENTER') {
      if (!centerId) {
        res.status(400);
        return next(new Error('Center selection is required for CENTER slots'));
      }
      const center = await Center.findOne({ _id: centerId, isActive: true });
      if (!center) {
        res.status(404);
        return next(new Error('Selected wellness center is inactive or not found'));
      }
      resolvedCenter = center._id;
    }

    const overlapping = await Slot.findOne({
      service: serviceId,
      sessionMode: mode,
      center: resolvedCenter,
      date,
      isActive: true,
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (overlapping) {
      res.status(409);
      return next(
        new Error(
          `Overlapping ${mode} slot exists (${overlapping.startTime} - ${overlapping.endTime}) on ${date}`
        )
      );
    }

    const slot = await Slot.create({
      service: serviceId,
      sessionMode: mode,
      center: resolvedCenter,
      date,
      startTime,
      endTime,
      capacity: Number(capacity),
    });

    const populated = await Slot.findById(slot._id)
      .populate('service', 'name category price duration')
      .populate('center', 'name city pinCode');

    res.status(201).json({
      success: true,
      message: 'Appointment slot created successfully',
      slot: populated,
    });
  } catch (error) {
    next(error);
  }
};

const updateSlot = async (req, res, next) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) {
      res.status(404);
      return next(new Error('Appointment slot not found'));
    }

    const nextDate = req.body.date || slot.date;
    const nextStart = req.body.startTime || slot.startTime;
    const nextEnd = req.body.endTime || slot.endTime;
    const nextCapacity =
      req.body.capacity !== undefined ? Number(req.body.capacity) : slot.capacity;

    if (!isValidDateStr(nextDate) || !isValidTimeStr(nextStart) || !isValidTimeStr(nextEnd)) {
      res.status(400);
      return next(new Error('Invalid date or time format'));
    }

    if (nextStart >= nextEnd) {
      res.status(400);
      return next(new Error('End time must be later than start time'));
    }

    if (nextCapacity < slot.bookedCount) {
      res.status(400);
      return next(new Error(`Capacity cannot be less than already booked count (${slot.bookedCount})`));
    }

    const overlapping = await Slot.findOne({
      _id: { $ne: slot._id },
      service: slot.service,
      sessionMode: slot.sessionMode,
      center: slot.center,
      date: nextDate,
      isActive: true,
      startTime: { $lt: nextEnd },
      endTime: { $gt: nextStart },
    });

    if (overlapping) {
      res.status(409);
      return next(
        new Error(`Overlapping slot exists (${overlapping.startTime} - ${overlapping.endTime}) on ${nextDate}`)
      );
    }

    slot.date = nextDate;
    slot.startTime = nextStart;
    slot.endTime = nextEnd;
    slot.capacity = nextCapacity;
    if (req.body.isActive !== undefined) slot.isActive = Boolean(req.body.isActive);

    await slot.save();
    const populated = await Slot.findById(slot._id)
      .populate('service', 'name category price duration')
      .populate('center', 'name city pinCode');

    res.status(200).json({
      success: true,
      message: 'Appointment slot updated successfully',
      slot: populated,
    });
  } catch (error) {
    next(error);
  }
};

const deleteSlot = async (req, res, next) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) {
      res.status(404);
      return next(new Error('Appointment slot not found'));
    }

    slot.isActive = false;
    await slot.save();

    res.status(200).json({
      success: true,
      message: 'Appointment slot deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSlots, getAvailableSlots, createSlot, updateSlot, deleteSlot };