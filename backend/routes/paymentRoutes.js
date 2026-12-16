const express = require('express');
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  markPaymentFailed,
  getMyPayments,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { paymentLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/create-order', protect, paymentLimiter, createOrder);
router.post('/verify', protect, paymentLimiter, verifyPayment);
router.post('/fail', protect, markPaymentFailed);
router.get('/my-payments', protect, getMyPayments);

module.exports = router;