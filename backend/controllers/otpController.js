const bcrypt = require('bcryptjs');
const User = require('../models/User');
const OTP = require('../models/OTP');
const PendingRegistration = require('../models/PendingRegistration');
const { sendOtpEmail, sendMagicLinkEmail } = require('../services/emailService');
const generateTokenAndSetCookie = require('../utils/generateToken');
const {
  generateNumericOtp,
  hashValue,
  verifyHashedValue,
  generateResetToken,
} = require('../utils/generateOTP');
const {
  isValidName,
  isValidEmail,
  isTrustedRegistrationEmail,
  hasValidEmailMx,
  isValidPhone,
  isStrongPassword,
} = require('../validators/inputValidators');

const OTP_EXPIRY_MS = 5 * 60 * 1000;       // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000;    // 60 seconds
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000;

const createAndSendOtpRecord = async ({ email, name, purpose }) => {
  const now = Date.now();
  const existingOtp = await OTP.findOne({ email, purpose });

  if (existingOtp && !existingOtp.isUsed && existingOtp.resendAvailableAt > new Date(now)) {
    const waitSeconds = Math.ceil((existingOtp.resendAvailableAt.getTime() - now) / 1000);
    const err = new Error(`Please wait ${waitSeconds} seconds before requesting a new OTP.`);
    err.statusCode = 429;
    throw err;
  }

  const otp = generateNumericOtp();
  const otpHash = hashValue(otp);

  await OTP.findOneAndUpdate(
    { email, purpose },
    {
      email,
      purpose,
      otpHash,
      attempts: 0,
      isUsed: false,
      expiresAt: new Date(now + OTP_EXPIRY_MS),
      resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      cleanupAt: new Date(now + 20 * 60 * 1000),
    },
    { upsert: true, new: true }
  );

  await sendOtpEmail({ toEmail: email, name, otp, purpose });
};

// POST /api/auth/register
const initiateRegistration = async (req, res, next) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !email || !phone || !password || !confirmPassword) {
      res.status(400);
      return next(new Error('All fields are required'));
    }
    if (!isValidName(name)) {
      res.status(400);
      return next(new Error('Please enter a valid full name (letters and spaces only, 2-80 chars)'));
    }
    if (!isTrustedRegistrationEmail(email)) {
      res.status(400);
      return next(
        new Error(
          'Temporary or unrecognized email domains are not allowed. Please use Gmail, Outlook, Yahoo, iCloud, Proton, or an institutional email.'
        )
      );
    }
    const mxValid = await hasValidEmailMx(email);
    if (!mxValid) {
      res.status(400);
      return next(new Error('This email domain cannot receive mail. Please use an active email address.'));
    }
    if (!isValidPhone(phone)) {
      res.status(400);
      return next(new Error('Please provide a valid 10 to 15 digit phone number'));
    }
    if (password !== confirmPassword) {
      res.status(400);
      return next(new Error('Passwords do not match'));
    }
    if (!isStrongPassword(password)) {
      res.status(400);
      return next(
        new Error('Password must be at least 8 characters and include uppercase, lowercase, and a number')
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409);
      return next(new Error('An account with this email is already registered'));
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await PendingRegistration.findOneAndUpdate(
      { email: normalizedEmail },
      {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        passwordHash,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
      { upsert: true, new: true }
    );

    await createAndSendOtpRecord({
      email: normalizedEmail,
      name: name.trim(),
      purpose: 'registration',
    });

    res.status(200).json({
      success: true,
      message: 'Verification OTP sent to your email. Please verify within 5 minutes.',
      email: normalizedEmail,
      resendCooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// POST /api/auth/verify-registration-otp
const verifyRegistrationOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp || !/^\d{6}$/.test(String(otp).trim())) {
      res.status(400);
      return next(new Error('Valid email and 6-digit OTP are required'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409);
      return next(new Error('This email is already registered. Please log in.'));
    }

    const otpRecord = await OTP.findOne({ email: normalizedEmail, purpose: 'registration' });
    if (!otpRecord || otpRecord.isUsed) {
      res.status(400);
      return next(new Error('No active verification OTP found. Please request a new OTP.'));
    }

    if (otpRecord.expiresAt < new Date()) {
      res.status(400);
      return next(new Error('OTP has expired (5-minute limit). Please click Resend OTP.'));
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      res.status(429);
      return next(new Error('Maximum verification attempts exceeded. Please request a new OTP.'));
    }

    if (!verifyHashedValue(otp, otpRecord.otpHash)) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = MAX_OTP_ATTEMPTS - otpRecord.attempts;
      res.status(400);
      return next(
        new Error(
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Maximum verification attempts exceeded. Please request a new OTP.'
        )
      );
    }

    const pending = await PendingRegistration.findOne({ email: normalizedEmail });
    if (!pending) {
      res.status(400);
      return next(new Error('Registration session expired. Please register again.'));
    }

    const user = new User({
      name: pending.name,
      email: pending.email,
      phone: pending.phone,
      password: pending.passwordHash,
      role: 'USER',
    });
    user.$locals.skipPasswordHash = true;
    await user.save();

    otpRecord.isUsed = true;
    await otpRecord.save();
    await OTP.deleteOne({ _id: otpRecord._id });
    await PendingRegistration.deleteOne({ _id: pending._id });

    res.status(201).json({
      success: true,
      message: 'Email verified and account created successfully! Please sign in.',
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/resend-registration-otp
const resendRegistrationOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      return next(new Error('Email address is required'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const pending = await PendingRegistration.findOne({ email: normalizedEmail });
    if (!pending) {
      res.status(404);
      return next(new Error('No pending registration found for this email. Please submit the registration form again.'));
    }

    await createAndSendOtpRecord({
      email: normalizedEmail,
      name: pending.name,
      purpose: 'registration',
    });

    res.status(200).json({
      success: true,
      message: 'A new 6-digit OTP has been sent to your email.',
      resendCooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      res.status(400);
      return next(new Error('Please enter a valid email address'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (process.env.NODE_ENV !== 'production') {
      console.log('[ForgotPassword]', normalizedEmail, '| found:', Boolean(user), '| active:', Boolean(user?.isActive));
    }

    // Prevent email enumeration: always return generic success when email doesn't exist
    if (user && user.isActive) {
      await createAndSendOtpRecord({
        email: normalizedEmail,
        name: user.name,
        purpose: 'password_reset',
      });
    }

    res.status(200).json({
      success: true,
      message: 'If an active account exists with this email, a 6-digit password reset OTP has been sent.',
      resendCooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// POST /api/auth/verify-reset-otp
const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp || !/^\d{6}$/.test(String(otp).trim())) {
      res.status(400);
      return next(new Error('Valid email and 6-digit OTP are required'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await OTP.findOne({ email: normalizedEmail, purpose: 'password_reset' });

    if (!otpRecord || otpRecord.isUsed) {
      res.status(400);
      return next(new Error('Invalid or already used OTP. Please request a new password reset code.'));
    }

    if (otpRecord.expiresAt < new Date()) {
      res.status(400);
      return next(new Error('OTP has expired (5-minute limit). Please click Resend OTP.'));
    }

    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      res.status(429);
      return next(new Error('Maximum verification attempts exceeded. Please request a new OTP.'));
    }

    if (!verifyHashedValue(otp, otpRecord.otpHash)) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      const remaining = MAX_OTP_ATTEMPTS - otpRecord.attempts;
      res.status(400);
      return next(
        new Error(
          remaining > 0
            ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
            : 'Maximum verification attempts exceeded. Please request a new OTP.'
        )
      );
    }

    const resetToken = generateResetToken();
    otpRecord.isUsed = true;
    otpRecord.resetTokenHash = hashValue(resetToken);
    otpRecord.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
    await otpRecord.save();

    res.status(200).json({
      success: true,
      message: 'OTP verified. You can now set a new password.',
      resetToken,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/resend-reset-otp
const resendResetOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      res.status(400);
      return next(new Error('Please enter a valid email address'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (user && user.isActive) {
      await createAndSendOtpRecord({
        email: normalizedEmail,
        name: user.name,
        purpose: 'password_reset',
      });
    }

    res.status(200).json({
      success: true,
      message: 'If an active account exists with this email, a new 6-digit OTP has been sent.',
      resendCooldownSeconds: 60,
      expiresInSeconds: 300,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, newPassword, confirmNewPassword } = req.body;

    if (!email || !resetToken || !newPassword || !confirmNewPassword) {
      res.status(400);
      return next(new Error('All password reset fields are required'));
    }

    if (newPassword !== confirmNewPassword) {
      res.status(400);
      return next(new Error('New passwords do not match'));
    }

    if (!isStrongPassword(newPassword)) {
      res.status(400);
      return next(
        new Error('Password must be at least 8 characters and include uppercase, lowercase, and a number')
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otpRecord = await OTP.findOne({
      email: normalizedEmail,
      purpose: 'password_reset',
      isUsed: true,
    });

    if (
      !otpRecord ||
      !otpRecord.resetTokenHash ||
      !otpRecord.resetTokenExpiresAt ||
      otpRecord.resetTokenExpiresAt < new Date() ||
      !verifyHashedValue(resetToken, otpRecord.resetTokenHash)
    ) {
      res.status(401);
      return next(new Error('Unauthorized or expired password reset session. Please restart Forgot Password.'));
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      res.status(404);
      return next(new Error('User account not found'));
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1; // Invalidate all existing JWT sessions
    await user.save();

    await OTP.deleteOne({ _id: otpRecord._id });

    // Clear any active cookie without logging the user in automatically
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('elderwell_token', '', {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      expires: new Date(0),
    });

    res.status(200).json({
      success: true,
      message: 'Password reset successful! Please sign in with your new password.',
    });
  } catch (error) {
    next(error);
  }
};


// POST /api/auth/magic-link
const sendMagicLoginLink = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      res.status(400);
      return next(new Error('Please enter a valid email address'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (user && user.isActive && user.role !== 'ADMIN') {
      const now = Date.now();
      const existing = await OTP.findOne({ email: normalizedEmail, purpose: 'magic_login' });
      if (existing && !existing.isUsed && existing.resendAvailableAt > new Date(now)) {
        const waitSeconds = Math.ceil((existing.resendAvailableAt.getTime() - now) / 1000);
        res.status(429);
        return next(new Error(`Please wait ${waitSeconds} seconds before requesting another magic link.`));
      }

      const rawToken = generateResetToken();
      await OTP.findOneAndUpdate(
        { email: normalizedEmail, purpose: 'magic_login' },
        {
          email: normalizedEmail,
          purpose: 'magic_login',
          otpHash: hashValue(rawToken),
          attempts: 0,
          isUsed: false,
          expiresAt: new Date(now + 10 * 60 * 1000),
          resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS),
          cleanupAt: new Date(now + 15 * 60 * 1000),
        },
        { upsert: true, new: true }
      );

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const magicUrl = `${clientUrl}/magic-login?token=${rawToken}&email=${encodeURIComponent(normalizedEmail)}`;

      await sendMagicLinkEmail({
        toEmail: normalizedEmail,
        name: user.name,
        magicUrl,
      });
    }

    res.status(200).json({
      success: true,
      message: 'If an active account exists with this email, a Magic Sign-In Link has been sent.',
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/magic-link/verify
const verifyMagicLoginLink = async (req, res, next) => {
  try {
    const { email, token } = req.body;
    if (!email || !token) {
      res.status(400);
      return next(new Error('Invalid or incomplete magic sign-in link'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = await OTP.findOne({ email: normalizedEmail, purpose: 'magic_login', isUsed: false });

    if (!record || record.expiresAt < new Date() || !verifyHashedValue(token, record.otpHash)) {
      res.status(401);
      return next(new Error('This magic sign-in link is invalid or has expired. Please request a new one.'));
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !user.isActive) {
      res.status(403);
      return next(new Error('Account not found or deactivated.'));
    }

    await OTP.deleteOne({ _id: record._id });
    generateTokenAndSetCookie(res, user._id, user.tokenVersion || 0);

    res.status(200).json({
      success: true,
      message: 'Signed in successfully via Magic Link',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  initiateRegistration,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  forgotPassword,
  verifyResetOtp,
  resendResetOtp,
  resetPassword,
  sendMagicLoginLink,
  verifyMagicLoginLink,
};