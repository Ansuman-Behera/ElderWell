const express = require('express');
const router = express.Router();
const {
  getSlots,
  getAvailableSlots,
  createSlot,
  updateSlot,
  deleteSlot,
} = require('../controllers/slotController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/available', getAvailableSlots);
router.get('/', protect, authorize('ADMIN'), getSlots);
router.post('/', protect, authorize('ADMIN'), createSlot);
router.put('/:id', protect, authorize('ADMIN'), updateSlot);
router.delete('/:id', protect, authorize('ADMIN'), deleteSlot);

module.exports = router;