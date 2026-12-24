const { createUserNotification } = require('../services/notificationService');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Slot = require('../models/Slot');
const { Service } = require('../models/Service');
const generateBookingId = require('../utils/generateBookingId');
const validateHybridBooking = require('../utils/validateHybridBooking');
const { sendBookingNotificationEmail } = require('../services/emailService');
const {
  BOOKING_CUTOFF_MINUTES,
  isSlotBookable,
  getBookableSlotCondition,
} = require('../validators/inputValidators');
const {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} = require('../services/paymentService');

const createOrder = async (req, res, next) => {
  try {
    const { serviceId, slotId, sessionMode, homeAddress, centerId, notes } = req.body;
    if (!serviceId || !slotId) {
      res.status(400);
      return next(new Error('Service and slot are required'));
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
      paymentMethod: 'PREPAID',
    });

    if (!isSlotBookable(slot.date, slot.startTime, BOOKING_CUTOFF_MINUTES)) {
      res.status(400);
      return next(
        new Error(`Online booking closes ${BOOKING_CUTOFF_MINUTES} minutes before the session starts.`)
      );
    }

    if (slot.bookedCount >= slot.capacity) {
      res.status(400);
      return next(new Error('Selected appointment slot is already full'));
    }

    const existingConfirmed = await Booking.findOne({
      user: req.user._id,
      slot: slot._id,
      bookingStatus: 'CONFIRMED',
    });

    if (existingConfirmed) {
      res.status(409);
      return next(new Error('You already have a confirmed booking for this slot'));
    }

    const bookingRef = generateBookingId();
    const order = await createRazorpayOrder({
      amountInRupees: service.price,
      receipt: bookingRef,
      notes: {
        bookingRef,
        sessionMode: hybridData.sessionMode,
        userId: req.user._id.toString(),
        serviceId: service._id.toString(),
        slotId: slot._id.toString(),
      },
    });

    const booking = await Booking.create({
      user: req.user._id,
      service: service._id,
      slot: slot._id,
      bookingId: bookingRef,
      sessionMode: hybridData.sessionMode,
      homeAddress: hybridData.homeAddress,
      center: hybridData.center,
      centerDetails: hybridData.centerDetails,
      appointmentDate: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      amount: service.price,
      paymentMethod: 'PREPAID',
      paymentStatus: 'PENDING',
      bookingStatus: 'PENDING_PAYMENT',
      notes: notes?.trim(),
    });

    await Payment.create({
      user: req.user._id,
      booking: booking._id,
      razorpayOrderId: order.id,
      amount: service.price,
      method: 'PREPAID',
      status: 'PENDING',
      refundStatus: 'NONE',
    });

    res.status(201).json({
      success: true,
      order,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
      booking,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400);
      return next(new Error('Missing Razorpay payment verification details'));
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      res.status(404);
      return next(new Error('Payment order record not found'));
    }

    const booking = await Booking.findById(bookingId || payment.booking);
    if (!booking) {
      res.status(404);
      return next(new Error('Associated booking not found'));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Unauthorized payment verification attempt'));
    }

    if (payment.status === 'PAID' && booking.bookingStatus === 'CONFIRMED') {
      const populated = await Booking.findById(booking._id)
        .populate('service', 'name category duration price')
        .populate('center', 'name address city pinCode')
        .populate('slot', 'date startTime endTime sessionMode');

      return res.status(200).json({
        success: true,
        message: 'Payment already verified and booking confirmed',
        booking: populated,
        payment,
      });
    }

    const isAuthentic = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isAuthentic) {
      payment.status = 'FAILED';
      await payment.save();
      booking.paymentStatus = 'FAILED';
      booking.bookingStatus = 'CANCELLED';
      booking.cancellationReason = 'Payment signature verification failed';
      await booking.save();

      res.status(400);
      return next(new Error('Invalid payment signature. Payment verification failed.'));
    }

    const reservedSlot = await Slot.findOneAndUpdate(
      {
        _id: booking.slot,
        isActive: true,
        $expr: { $lt: ['$bookedCount', '$capacity'] },
        ...getBookableSlotCondition(),
      },
      { $inc: { bookedCount: 1 } },
      { new: true }
    );

    if (!reservedSlot) {
      payment.razorpayPaymentId = razorpay_payment_id;
      payment.razorpaySignature = razorpay_signature;
      payment.status = 'PAID';
      payment.refundStatus = 'PENDING';
      payment.paidAt = new Date();
      await payment.save();

      booking.paymentStatus = 'PAID';
      booking.bookingStatus = 'CANCELLED';
      booking.cancellationReason = 'Slot filled or passed booking cutoff before payment completed; refund initiated';
      await booking.save();

      res.status(409);
      return next(
        new Error('Sorry, this slot reached capacity or passed the booking cutoff while payment was processing. A refund has been queued.')
      );
    }

    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'PAID';
    payment.paidAt = new Date();
    await payment.save();

    booking.paymentStatus = 'PAID';
    booking.bookingStatus = 'CONFIRMED';
    await booking.save();

    const populatedBooking = await Booking.findById(booking._id)
      .populate('service', 'name category duration price')
      .populate('center', 'name address city pinCode')
      .populate('slot', 'date startTime endTime sessionMode');

    sendBookingNotificationEmail({
      toEmail: req.user.email,
      name: req.user.name,
      booking: populatedBooking,
      serviceName: populatedBooking.service?.name || 'Wellness Session',
      action: 'confirmed',
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified and appointment confirmed',
      booking: populatedBooking,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

const markPaymentFailed = async (req, res, next) => {
  try {
    const { bookingId, reason } = req.body;
    if (!bookingId) {
      res.status(400);
      return next(new Error('Booking ID is required'));
    }

    const booking = await Booking.findById(bookingId);
    if (!booking || booking.user.toString() !== req.user._id.toString()) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    if (booking.bookingStatus === 'PENDING_PAYMENT') {
      booking.bookingStatus = 'CANCELLED';
      booking.paymentStatus = 'FAILED';
      booking.cancellationReason = reason || 'Payment cancelled or failed during checkout';
      await booking.save();

      await Payment.updateOne({ booking: booking._id, status: 'PENDING' }, { status: 'FAILED' });
    }

    res.status(200).json({ success: true, message: 'Pending checkout cancelled safely' });
  } catch (error) {
    next(error);
  }
};

const handleWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const isValid = verifyWebhookSignature(req.body, signature);

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event === 'payment.captured') {
      const entity = event.payload?.payment?.entity;
      const orderId = entity?.order_id;
      const paymentId = entity?.id;

      if (orderId) {
        const payment = await Payment.findOne({ razorpayOrderId: orderId });
        if (payment && payment.status !== 'PAID') {
          const booking = await Booking.findById(payment.booking);
          if (booking && booking.bookingStatus === 'PENDING_PAYMENT') {
            const reservedSlot = await Slot.findOneAndUpdate(
              {
                _id: booking.slot,
                isActive: true,
                $expr: { $lt: ['$bookedCount', '$capacity'] },
                ...getBookableSlotCondition(),
              },
              { $inc: { bookedCount: 1 } },
              { new: true }
            );

            payment.razorpayPaymentId = paymentId;
            payment.status = 'PAID';
            payment.paidAt = new Date();

            if (reservedSlot) {
              booking.paymentStatus = 'PAID';
              booking.bookingStatus = 'CONFIRMED';
            } else {
              payment.refundStatus = 'PENDING';
              booking.paymentStatus = 'PAID';
              booking.bookingStatus = 'CANCELLED';
              booking.cancellationReason = 'Slot full or past cutoff during webhook reconciliation';
            }

            await payment.save();
            await booking.save();
          }
        }
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error.message);
    res.status(500).json({ received: false });
  }
};

const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate({
        path: 'booking',
        select: 'bookingId sessionMode appointmentDate startTime endTime bookingStatus service',
        populate: { path: 'service', select: 'name category' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: payments.length, payments });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, verifyPayment, markPaymentFailed, handleWebhook, getMyPayments };