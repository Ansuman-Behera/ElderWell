const User = require('../models/User');
const generateTokenAndSetCookie = require('../utils/generateToken');
const {
  isValidName,
  isValidPhone,
  isStrongPassword,
} = require('../validators/inputValidators');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error('Email and password are required'));
    }

    if (!/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      res.status(400);
      return next(new Error('Please enter a valid email address'));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user) {
      res.status(401);
      return next(new Error('Invalid email or password'));
    }

    if (!user.password) {
      res.status(400);
      return next(
        new Error('This account uses Google Sign-In. Please click "Continue with Google".')
      );
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error('Your account has been deactivated. Contact support.'));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.status(401);
      return next(new Error('Invalid email or password'));
    }

    generateTokenAndSetCookie(res, user._id, user.tokenVersion || 0);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/google
const googleLogin = async (req, res, next) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      res.status(400);
      return next(new Error('Google access token is required'));
    }

    const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!googleRes.ok) {
      res.status(401);
      return next(new Error('Failed to verify Google account token'));
    }

    const profile = await googleRes.json();
    if (!profile?.email || !profile.email_verified) {
      res.status(401);
      return next(new Error('Your Google account email must be verified'));
    }

    const normalizedEmail = profile.email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        name: profile.name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        phone: '',
        authProvider: 'google',
        avatar: profile.picture || '',
        role: 'USER',
      });
    } else {
      if (user.role === 'ADMIN') {
        res.status(403);
        return next(new Error('Administrator accounts must sign in with email and password.'));
      }
      if (!user.isActive) {
        res.status(403);
        return next(new Error('Your account has been deactivated. Contact support.'));
      }
      if (!user.avatar && profile.picture) {
        user.avatar = profile.picture;
        await user.save();
      }
    }

    generateTokenAndSetCookie(res, user._id, user.tokenVersion || 0);

    res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const logout = (req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('elderwell_token', '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    expires: new Date(0),
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, emergencyContact } = req.body;

    if (!name || !phone) {
      res.status(400);
      return next(new Error('Name and phone number are required'));
    }

    if (!isValidName(name)) {
      res.status(400);
      return next(new Error('Please enter a valid full name (letters and spaces only)'));
    }

    if (!isValidPhone(phone)) {
      res.status(400);
      return next(new Error('Please provide a valid 10 to 15 digit phone number'));
    }

    const updateFields = {
      name: name.trim(),
      phone: phone.trim(),
    };

    if (emergencyContact && typeof emergencyContact === 'object') {
      const ecPhone = String(emergencyContact.phone || '').trim();
      if (ecPhone && !isValidPhone(ecPhone)) {
        res.status(400);
        return next(new Error('Please enter a valid emergency contact phone number'));
      }
      updateFields.emergencyContact = {
        name: String(emergencyContact.name || '').trim(),
        phone: ecPhone,
        relation: String(emergencyContact.relation || '').trim(),
      };
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateFields, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      res.status(400);
      return next(new Error('All password fields are required'));
    }

    if (newPassword !== confirmNewPassword) {
      res.status(400);
      return next(new Error('New passwords do not match'));
    }

    if (!isStrongPassword(newPassword)) {
      res.status(400);
      return next(
        new Error('New password must be at least 8 characters with uppercase, lowercase, and a number')
      );
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      res.status(401);
      return next(new Error('Current password is incorrect'));
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    generateTokenAndSetCookie(res, user._id, user.tokenVersion);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, googleLogin, logout, getMe, updateProfile, changePassword };