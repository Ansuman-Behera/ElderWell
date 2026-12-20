const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const { Service } = require('../models/Service');

const recalculateServiceRating = async (serviceId) => {
  const agg = await Review.aggregate([
    { $match: { service: new mongoose.Types.ObjectId(serviceId) } },
    {
      $group: {
        _id: '$service',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = agg[0] ? Math.round(agg[0].avgRating * 10) / 10 : 0;
  const count = agg[0] ? agg[0].count : 0;

  await Service.findByIdAndUpdate(serviceId, {
    averageRating: avg,
    reviewCount: count,
  });
};

// GET /api/reviews/service/:serviceId
const getServiceReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ service: req.params.serviceId })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/reviews
const createOrUpdateReview = async (req, res, next) => {
  try {
    const { serviceId, rating, comment } = req.body;

    if (!serviceId || !rating || !comment) {
      res.status(400);
      return next(new Error('Service, star rating, and review comment are required'));
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      res.status(400);
      return next(new Error('Rating must be between 1 and 5'));
    }

    // Only allow verified members with a COMPLETED appointment for this service
    const completedBooking = await Booking.findOne({
      user: req.user._id,
      service: serviceId,
      bookingStatus: 'COMPLETED',
    });

    if (!completedBooking) {
      res.status(403);
      return next(
        new Error('You can review a wellness service after completing an appointment.')
      );
    }

    const review = await Review.findOneAndUpdate(
      { user: req.user._id, service: serviceId },
      { rating: numericRating, comment: String(comment).trim() },
      { upsert: true, new: true, runValidators: true }
    ).populate('user', 'name');

    await recalculateServiceRating(serviceId);

    res.status(201).json({
      success: true,
      message: 'Thank you! Your review has been published.',
      review,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getServiceReviews, createOrUpdateReview };