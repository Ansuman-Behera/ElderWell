const jwt = require('jsonwebtoken');

const generateTokenAndSetCookie = (res, userId, tokenVersion = 0) => {
  const token = jwt.sign({ id: userId, tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('elderwell_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
};

module.exports = generateTokenAndSetCookie;