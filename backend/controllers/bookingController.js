const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const Payment = require('../models/Payment');
const generateBookingId = require('../utils/generateBookingId');
const {
  BOOKING_CUTOFF_MINUTES,
  getBookableSlotCondition,
} = require('../validators/inputValidators');

const createBooking = async (req, res, next) => {
  let reservedSlot = null;

  try {
    const { serviceId, slotId, paymentMethod, notes } = req.body;

    if (!serviceId || !slotId) {
      res.status(400);
      return next(new Error('Service and appointment slot are required'));
    }

    if (paymentMethod && paymentMethod !== 'COD') {
      res.status(400);
      return next(new Error('Use /api/payments/create-order for PREPAID bookings.'));
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      res.status(404);
      return next(new Error('Selected wellness service is unavailable'));
    }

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

    const populatedBooking = await Booking.findById(booking._id)
      .populate('service', 'name category duration price image')
      .populate('slot', 'date startTime endTime');

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully with Cash on Delivery',
      booking: populatedBooking,
    });
  } catch (error) {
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
    const bookings = await Booking.find({
      user: req.user._id,
      bookingStatus: { $in: ['CONFIRMED', 'PENDING_PAYMENT'] },
    })
      .populate('service', 'name category duration price image')
      .populate('slot', 'date startTime endTime')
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
      .populate('slot', 'date startTime endTime')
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
      .populate('user', 'name email phone')
      .populate('service', 'name category duration price image')
      .populate('slot', 'date startTime endTime');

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

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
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

module.exports = { createBooking, getMyBookings, getBookingHistory, getBookingById, cancelBooking };