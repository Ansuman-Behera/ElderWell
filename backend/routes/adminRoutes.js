const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  getUserBookingsByAdmin,
  toggleUserStatus,
  getAllBookings,
  updateBookingStatus,
  getAllPayments,
  markCodCollected,
  markRefundProcessed,
  getAllContactMessages,
  toggleContactMessageStatus,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('ADMIN'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.get('/users/:id/bookings', getUserBookingsByAdmin);
router.patch('/users/:id/status', toggleUserStatus);
router.get('/bookings', getAllBookings);
router.patch('/bookings/:id/status', updateBookingStatus);
router.get('/payments', getAllPayments);
router.patch('/payments/:id/cod-collect', markCodCollected);
router.patch('/payments/:id/refund', markRefundProcessed);
router.get('/messages', getAllContactMessages);
router.patch('/messages/:id/status', toggleContactMessageStatus);

module.exports = router;