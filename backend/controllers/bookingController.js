const { createUserNotification } = require('../services/notificationService');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const Payment = require('../models/Payment');
const generateBookingId = require('../utils/generateBookingId');
const validateHybridBooking = require('../utils/validateHybridBooking');
const { sendBookingNotificationEmail } = require('../services/emailService');
const {
  BOOKING_CUTOFF_MINUTES,
  getBookableSlotCondition,
} = require('../validators/inputValidators');

const createBooking = async (req, res, next) => {
  let reservedSlot = null;

  try {
    const { serviceId, slotId, sessionMode, homeAddress, centerId, paymentMethod, notes } =
      req.body;

    if (!serviceId || !slotId) {
      res.status(400);
      return next(new Error('Service and appointment slot are required'));
    }

    if (paymentMethod && paymentMethod !== 'COD') {
      res.status(400);
      return next(new Error('Use /api/payments/create-order for PREPAID bookings.'));
    }

    const [service, slot] = await Promise.all([
      Service.findById(serviceId),
      Slot.findById(slotId),
    ]);

    if (!service || !service.isActive) {
      res.status(404);
      return next(new Error('Selected wellness service is unavailable'));
    }

    if (!slot || !slot.isActive || slot.service.toString() !== service._id.toString()) {
      res.status(404);
      return next(new Error('Selected appointment slot is unavailable'));
    }

    const hybridData = await validateHybridBooking({
      service,
      slot,
      sessionMode: sessionMode || slot.sessionMode,
      homeAddress,
      centerId: centerId || slot.center,
      paymentMethod: 'COD',
    });

    const existingDuplicate = await Booking.findOne({
      user: req.user._id,
      slot: slotId,
      bookingStatus: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] },
    });

    if (existingDuplicate) {
      res.status(409);
      return next(new Error('You already have an active booking for this slot'));
    }

    reservedSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        service: service._id,
        sessionMode: hybridData.sessionMode,
        isActive: true,
        $expr: { $lt: ['$bookedCount', '$capacity'] },
        ...getBookableSlotCondition(),
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!reservedSlot) {
      res.status(400);
      return next(
        new Error(
          `Slot is full or booking closed (bookings close ${BOOKING_CUTOFF_MINUTES} minutes before start time).`
        )
      );
    }

    const booking = await Booking.create({
      user: req.user._id,
      service: service._id,
      slot: reservedSlot._id,
      bookingId: generateBookingId(),
      sessionMode: hybridData.sessionMode,
      homeAddress: hybridData.homeAddress,
      center: hybridData.center,
      centerDetails: hybridData.centerDetails,
      appointmentDate: reservedSlot.date,
      startTime: reservedSlot.startTime,
      endTime: reservedSlot.endTime,
      amount: service.price,
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      bookingStatus: 'CONFIRMED',
      notes: notes?.trim(),
    });

    await Payment.create({
      user: req.user._id,
      booking: booking._id,
      amount: service.price,
      method: 'COD',
      status: 'PENDING',
      refundStatus: 'NONE',
    });

    sendBookingNotificationEmail({
      toEmail: req.user.email,
      name: req.user.name,
      booking,
      serviceName: service.name,
      action: 'confirmed',
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('service', 'name category duration price image availableModes')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode');

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully with Cash on Delivery',
      booking: populatedBooking,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    if (reservedSlot) {
      await Slot.updateOne(
        { _id: reservedSlot._id, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }
    next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    await Booking.updateMany(
      { user: req.user._id, bookingStatus: 'PENDING_PAYMENT', createdAt: { $lt: cutoff } },
      { bookingStatus: 'CANCELLED', paymentStatus: 'FAILED', cancellationReason: 'Checkout expired' }
    );

    const bookings = await Booking.find({
      user: req.user._id,
      bookingStatus: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] },
    })
      .populate('service', 'name category duration price image')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode')
      .sort({ appointmentDate: 1, startTime: 1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

const getBookingHistory = async (req, res, next) => {
  try {
    const allBookings = await Booking.find({ user: req.user._id })
      .populate('service', 'name category duration price image')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode')
      .sort({ createdAt: -1 });

    const historyBookings = allBookings.filter((b) =>
      ['COMPLETED', 'CANCELLED'].includes(b.bookingStatus)
    );

    const stats = {
      total: allBookings.filter((b) => b.bookingStatus !== 'PENDING_PAYMENT').length,
      upcoming: allBookings.filter((b) => b.bookingStatus === 'CONFIRMED').length,
      completed: allBookings.filter((b) => b.bookingStatus === 'COMPLETED').length,
      cancelled: allBookings.filter((b) => b.bookingStatus === 'CANCELLED').length,
    };

    res.status(200).json({ success: true, stats, bookings: historyBookings });
  } catch (error) {
    next(error);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email phone emergencyContact')
      .populate('service', 'name category duration price image')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode');

    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      res.status(403);
      return next(new Error('You are not authorized to view this booking'));
    }

    const payment = await Payment.findOne({ booking: booking._id });
    res.status(200).json({ success: true, booking, payment });
  } catch (error) {
    next(error);
  }
};

const rescheduleBooking = async (req, res, next) => {
  let newReservedSlot = null;

  try {
    const { newSlotId } = req.body;
    if (!newSlotId) {
      res.status(400);
      return next(new Error('Please select a new appointment slot'));
    }

    const booking = await Booking.findById(req.params.id).populate('service', 'name');
    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('You are not authorized to reschedule this booking'));
    }

    if (booking.bookingStatus !== 'CONFIRMED') {
      res.status(400);
      return next(new Error('Only confirmed upcoming appointments can be rescheduled'));
    }

    if (booking.slot.toString() === newSlotId) {
      res.status(400);
      return next(new Error('Please choose a different time slot'));
    }

    const duplicateCheck = await Booking.findOne({
      user: req.user._id,
      slot: newSlotId,
      bookingStatus: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] },
    });

    if (duplicateCheck) {
      res.status(409);
      return next(new Error('You already have another booking for the selected slot'));
    }

    // Must match booking's sessionMode and center
    const slotMatchFilter = {
      _id: newSlotId,
      service: booking.service._id,
      sessionMode: booking.sessionMode,
      isActive: true,
      $expr: { $lt: ['$bookedCount', '$capacity'] },
      ...getBookableSlotCondition(),
    };
    if (booking.sessionMode === 'CENTER' && booking.center) {
      slotMatchFilter.center = booking.center;
    }

    newReservedSlot = await Slot.findOneAndUpdate(
      slotMatchFilter,
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!newReservedSlot) {
      res.status(400);
      return next(
        new Error(
          `Selected slot is full, closed, or incompatible with ${booking.sessionMode} mode.`
        )
      );
    }

    const oldSlotId = booking.slot;
    booking.slot = newReservedSlot._id;
    booking.appointmentDate = newReservedSlot.date;
    booking.startTime = newReservedSlot.startTime;
    booking.endTime = newReservedSlot.endTime;
    await booking.save();

    await Slot.updateOne(
      { _id: oldSlotId, bookedCount: { $gt: 0 } },
      { $inc: { bookedCount: -1 } }
    );

    sendBookingNotificationEmail({
      toEmail: req.user.email,
      name: req.user.name,
      booking,
      serviceName: booking.service?.name || 'Wellness Session',
      action: 'rescheduled',
    });

    const updated = await Booking.findById(booking._id)
      .populate('service', 'name category duration price image')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode');

    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully!',
      booking: updated,
    });
  } catch (error) {
    if (newReservedSlot) {
      await Slot.updateOne(
        { _id: newReservedSlot._id, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }
    next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('service', 'name');
    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      res.status(403);
      return next(new Error('You are not authorized to cancel this booking'));
    }

    if (booking.bookingStatus === 'COMPLETED') {
      res.status(400);
      return next(new Error('Completed appointments cannot be cancelled'));
    }

    if (booking.bookingStatus === 'CANCELLED') {
      res.status(400);
      return next(new Error('This appointment is already cancelled'));
    }

    const wasConfirmed = booking.bookingStatus === 'CONFIRMED';

    booking.bookingStatus = 'CANCELLED';
    booking.cancellationReason = req.body.reason?.trim() || 'Cancelled by user';
    booking.cancelledAt = new Date();
    await booking.save();

    if (wasConfirmed) {
      await Slot.updateOne(
        { _id: booking.slot, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );
    }

    const payment = await Payment.findOne({ booking: booking._id });
    if (payment) {
      if (booking.paymentMethod === 'PREPAID' && payment.status === 'PAID') {
        payment.refundStatus = 'PENDING';
        await payment.save();
      } else if (payment.status === 'PENDING') {
        payment.status = 'FAILED';
        await payment.save();
        booking.paymentStatus = 'FAILED';
        await booking.save();
      }
    }

    sendBookingNotificationEmail({
      toEmail: req.user.email,
      name: req.user.name,
      booking,
      serviceName: booking.service?.name || 'Wellness Session',
      action: 'cancelled',
    });

    res.status(200).json({
      success: true,
      message:
        booking.paymentMethod === 'PREPAID' && payment?.status === 'PAID'
          ? 'Booking cancelled. Refund has been initiated and slot availability restored.'
          : 'Booking cancelled and slot availability restored.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingHistory,
  getBookingById,
  rescheduleBooking,
  cancelBooking,
};