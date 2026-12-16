const crypto = require('crypto');

const generateBookingId = () => {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EW-${datePart}-${randomPart}`;
};

module.exports = generateBookingId;