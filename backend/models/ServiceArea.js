const mongoose = require('mongoose');

const serviceAreaSchema = new mongoose.Schema(
  {
    pinCode: {
      type: String,
      required: [true, '6-digit PIN code is required'],
      unique: true,
      trim: true,
      match: [/^\d{6}$/, 'PIN code must be exactly 6 digits'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 80,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: 80,
    },
    homeVisitAvailable: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

serviceAreaSchema.index({ pinCode: 1, isActive: 1, homeVisitAvailable: 1 });

module.exports = mongoose.model('ServiceArea', serviceAreaSchema);