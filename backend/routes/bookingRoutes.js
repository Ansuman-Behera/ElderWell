const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingHistory,
  getBookingById,
  rescheduleBooking,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createBooking);
router.get('/my-bookings', protect, getMyBookings);
router.get('/history', protect, getBookingHistory);
router.get('/:id', protect, getBookingById);
router.patch('/:id/reschedule', protect, rescheduleBooking);
router.patch('/:id/cancel', protect, cancelBooking);

module.exports = router;