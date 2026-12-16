const crypto = require('crypto');

const generateNumericOtp = () => {
  return String(crypto.randomInt(100000, 1000000));
};

const hashValue = (value) => {
  return crypto.createHash('sha256').update(String(value).trim()).digest('hex');
};

const verifyHashedValue = (plainValue, storedHash) => {
  if (!plainValue || !storedHash) return false;
  const computed = hashValue(plainValue);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(String(storedHash), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const generateResetToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

module.exports = {
  generateNumericOtp,
  hashValue,
  verifyHashedValue,
  generateResetToken,
};