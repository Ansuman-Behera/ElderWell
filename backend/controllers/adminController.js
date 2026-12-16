const User = require('../models/User');
const { Service } = require('../models/Service');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Slot = require('../models/Slot');

const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalServices,
      totalBookings,
      upcomingBookings,
      completedBookings,
      cancelledBookings,
      revenueAgg,
      pendingCodAgg,
      monthlyAgg,
      statusAgg,
      popularServicesAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'USER' }),
      Service.countDocuments({ isActive: true }),
      Booking.countDocuments({ bookingStatus: { $ne: 'PENDING_PAYMENT' } }),
      Booking.countDocuments({ bookingStatus: 'CONFIRMED' }),
      Booking.countDocuments({ bookingStatus: 'COMPLETED' }),
      Booking.countDocuments({ bookingStatus: 'CANCELLED' }),
      Payment.aggregate([
        { $match: { status: 'PAID', refundStatus: { $ne: 'PROCESSED' } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'PENDING', method: 'COD' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $match: { bookingStatus: { $ne: 'PENDING_PAYMENT' } } },
        {
          $group: {
            _id: { $substr: ['$appointmentDate', 0, 7] },
            bookings: { $sum: 1 },
            revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, '$amount', 0] } },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      Booking.aggregate([
        { $match: { bookingStatus: { $ne: 'PENDING_PAYMENT' } } },
        { $group: { _id: '$bookingStatus', count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $match: { bookingStatus: { $in: ['CONFIRMED', 'COMPLETED'] } } },
        { $group: { _id: '$service', count: { $sum: 1 }, revenue: { $sum: '$amount' } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'services',
            localField: '_id',
            foreignField: '_id',
            as: 'serviceInfo',
          },
        },
        { $unwind: '$serviceInfo' },
        { $project: { _id: 1, name: '$serviceInfo.name', count: 1, revenue: 1 } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      overview: {
        totalUsers,
        totalServices,
        totalBookings,
        upcomingBookings,
        completedBookings,
        cancelledBookings,
        totalRevenue: revenueAgg[0]?.total || 0,
        pendingPaymentsAmount: pendingCodAgg[0]?.total || 0,
        pendingPaymentsCount: pendingCodAgg[0]?.count || 0,
      },
      charts: {
        monthlyStats: monthlyAgg.map((item) => ({
          month: item._id,
          bookings: item.bookings,
          revenue: item.revenue,
        })),
        statusDistribution: statusAgg.map((item) => ({
          status: item._id,
          count: item.count,
        })),
        popularServices: popularServicesAgg,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const filter = { role: 'USER' };

    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

const getUserBookingsByAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }

    const bookings = await Booking.find({ user: user._id })
      .populate('service', 'name category price')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, user, bookings });
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }

    if (user.role === 'ADMIN') {
      res.status(400);
      return next(new Error('Cannot deactivate an administrator account'));
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user,
    });
  } catch (error) {
    next(error);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const { bookingId, date, serviceId, status } = req.query;
    const filter = {};

    if (bookingId && bookingId.trim()) filter.bookingId = new RegExp(bookingId.trim(), 'i');
    if (date) filter.appointmentDate = date;
    if (serviceId) filter.service = serviceId;
    if (status && status !== 'ALL') filter.bookingStatus = status;

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone')
      .populate('service', 'name category price duration')
      .populate('slot', 'date startTime endTime')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

const updateBookingStatus = async (req, res, next) => {
  try {
    const { bookingStatus } = req.body;
    const allowed = ['CONFIRMED', 'COMPLETED', 'CANCELLED'];

    if (!allowed.includes(bookingStatus)) {
      res.status(400);
      return next(new Error('Invalid booking status'));
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404);
      return next(new Error('Booking not found'));
    }

    if (booking.bookingStatus === 'COMPLETED') {
      res.status(400);
      return next(new Error('Completed bookings cannot be modified'));
    }

    const previousStatus = booking.bookingStatus;
    booking.bookingStatus = bookingStatus;

    if (bookingStatus === 'CANCELLED' && previousStatus === 'CONFIRMED') {
      booking.cancelledAt = new Date();
      booking.cancellationReason = req.body.reason || 'Cancelled by administrator';
      await Slot.updateOne(
        { _id: booking.slot, bookedCount: { $gt: 0 } },
        { $inc: { bookedCount: -1 } }
      );

      const payment = await Payment.findOne({ booking: booking._id });
      if (payment && payment.method === 'PREPAID' && payment.status === 'PAID') {
        payment.refundStatus = 'PENDING';
        await payment.save();
      }
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${bookingStatus}`,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

const getAllPayments = async (req, res, next) => {
  try {
    const { method, status, refundStatus } = req.query;
    const filter = {};

    if (method && method !== 'ALL') filter.method = method;
    if (status && status !== 'ALL') filter.status = status;
    if (refundStatus && refundStatus !== 'ALL') filter.refundStatus = refundStatus;

    const payments = await Payment.find(filter)
      .populate('user', 'name email phone')
      .populate({
        path: 'booking',
        select: 'bookingId appointmentDate startTime bookingStatus service',
        populate: { path: 'service', select: 'name' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: payments.length, payments });
  } catch (error) {
    next(error);
  }
};

const markCodCollected = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      res.status(404);
      return next(new Error('Payment record not found'));
    }

    if (payment.method !== 'COD') {
      res.status(400);
      return next(new Error('Only COD payments can be manually marked as collected'));
    }

    if (payment.status === 'PAID') {
      res.status(400);
      return next(new Error('COD payment is already recorded as PAID'));
    }

    payment.status = 'PAID';
    payment.paidAt = new Date();
    await payment.save();

    await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'PAID' });

    res.status(200).json({
      success: true,
      message: 'COD collection verified and recorded',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

const markRefundProcessed = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      res.status(404);
      return next(new Error('Payment record not found'));
    }

    if (payment.refundStatus !== 'PENDING') {
      res.status(400);
      return next(new Error('No pending refund exists for this payment'));
    }

    payment.refundStatus = 'PROCESSED';
    payment.status = 'REFUNDED';
    await payment.save();

    await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'REFUNDED' });

    res.status(200).json({
      success: true,
      message: 'Refund marked as processed',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers,
  getUserBookingsByAdmin,
  toggleUserStatus,
  getAllBookings,
  updateBookingStatus,
  getAllPayments,
  markCodCollected,
  markRefundProcessed,
};