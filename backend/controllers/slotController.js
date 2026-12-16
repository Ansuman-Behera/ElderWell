const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const { isValidDateStr, isValidTimeStr, getTodayDateStr } = require('../validators/inputValidators');

const getSlots = async (req, res, next) => {
  try {
    const { serviceId, date, includeInactive } = req.query;
    const filter = {};

    if (serviceId) filter.service = serviceId;
    if (date) filter.date = date;
    if (includeInactive !== 'true') filter.isActive = true;

    const slots = await Slot.find(filter)
      .populate('service', 'name category price duration isActive')
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({ success: true, count: slots.length, slots });
  } catch (error) {
    next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const { serviceId, date } = req.query;
    const today = getTodayDateStr();

    const filter = {
      isActive: true,
      $expr: { $lt: ['$bookedCount', '$capacity'] },
      date: date ? date : { $gte: today },
    };

    if (serviceId) filter.service = serviceId;

    const slots = await Slot.find(filter)
      .populate('service', 'name category price duration isActive')
      .sort({ date: 1, startTime: 1 });

    const activeServiceSlots = slots.filter((s) => s.service && s.service.isActive);

    res.status(200).json({
      success: true,
      count: activeServiceSlots.length,
      slots: activeServiceSlots,
    });
  } catch (error) {
    next(error);
  }
};

const createSlot = async (req, res, next) => {
  try {
    const { serviceId, date, startTime, endTime, capacity } = req.body;

    if (!serviceId || !date || !startTime || !endTime || !capacity) {
      res.status(400);
      return next(new Error('Service, date, start time, end time, and capacity are required'));
    }

    if (!isValidDateStr(date)) {
      res.status(400);
      return next(new Error('Date must be in YYYY-MM-DD format'));
    }

    if (!isValidTimeStr(startTime) || !isValidTimeStr(endTime)) {
      res.status(400);
      return next(new Error('Start time and end time must be in HH:mm format'));
    }

    if (startTime >= endTime) {
      res.status(400);
      return next(new Error('End time must be later than start time'));
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      res.status(404);
      return next(new Error('Selected service does not exist'));
    }

    const overlapping = await Slot.findOne({
      service: serviceId,
      date,
      isActive: true,
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (overlapping) {
      res.status(409);
      return next(
        new Error(`Overlapping slot exists (${overlapping.startTime} - ${overlapping.endTime}) on ${date}`)
      );
    }

    const slot = await Slot.create({
      service: serviceId,
      date,
      startTime,
      endTime,
      capacity: Number(capacity),
    });

    const populated = await slot.populate('service', 'name category price duration');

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
    const populated = await slot.populate('service', 'name category price duration');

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