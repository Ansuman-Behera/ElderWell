const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating between 1 and 5 is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Please share a brief review'],
      trim: true,
      minlength: [5, 'Review must be at least 5 characters'],
      maxlength: [600, 'Review cannot exceed 600 characters'],
    },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, service: 1 }, { unique: true });
reviewSchema.index({ service: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);