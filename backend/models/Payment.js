const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    razorpayOrderId: { type: String, trim: true, index: true },
    razorpayPaymentId: { type: String, trim: true, index: true },
    razorpaySignature: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ['PREPAID', 'COD'], required: true },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    refundStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'PROCESSED'],
      default: 'NONE',
    },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, method: 1 });

module.exports = mongoose.model('Payment', paymentSchema);