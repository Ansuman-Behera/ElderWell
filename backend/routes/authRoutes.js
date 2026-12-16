const express = require('express');
const router = express.Router();
const {
  login,
  googleLogin,
  logout,
  getMe,
  updateProfile,
  changePassword,
} = require('../controllers/authController');
const {
  initiateRegistration,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  forgotPassword,
  verifyResetOtp,
  resendResetOtp,
  resetPassword,
  sendMagicLoginLink,
  verifyMagicLoginLink,
} = require('../controllers/otpController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter, otpLimiter } = require('../middleware/rateLimitMiddleware');

// Registration with Email OTP
router.post('/register', otpLimiter, initiateRegistration);
router.post('/verify-registration-otp', otpLimiter, verifyRegistrationOtp);
router.post('/resend-registration-otp', otpLimiter, resendRegistrationOtp);

// Forgot Password with Email OTP
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/verify-reset-otp', otpLimiter, verifyResetOtp);
router.post('/resend-reset-otp', otpLimiter, resendResetOtp);
router.post('/reset-password', otpLimiter, resetPassword);

// Passwordless Magic Link Sign-In
router.post('/magic-link', otpLimiter, sendMagicLoginLink);
router.post('/magic-link/verify', otpLimiter, verifyMagicLoginLink);

// Standard & Google OAuth Authentication
router.post('/google', authLimiter, googleLogin);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;