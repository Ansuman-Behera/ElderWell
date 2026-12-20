const express = require('express');
const router = express.Router();
const { getServiceReviews, createOrUpdateReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/service/:serviceId', getServiceReviews);
router.post('/', protect, createOrUpdateReview);

module.exports = router;