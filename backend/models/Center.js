const mongoose = require('mongoose');

const centerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Center name is required'],
      trim: true,
      maxlength: 120,
    },
    address: {
      type: String,
      required: [true, 'Center street address is required'],
      trim: true,
      maxlength: 250,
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
    pinCode: {
      type: String,
      required: [true, '6-digit PIN code is required'],
      trim: true,
      match: [/^\d{6}$/, 'PIN code must be exactly 6 digits'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

centerSchema.index({ isActive: 1, city: 1 });

module.exports = mongoose.model('Center', centerSchema);