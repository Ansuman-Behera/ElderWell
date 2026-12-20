const express = require('express');
const router = express.Router();
const {
  checkPinServiceability,
  getActiveCenters,
  getAllServiceAreas,
  createServiceArea,
  updateServiceArea,
  deleteServiceArea,
  getAllCentersAdmin,
  createCenter,
  updateCenter,
  deleteCenter,
} = require('../controllers/locationController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Public read endpoints for booking wizard
router.get('/check-pin/:pinCode', checkPinServiceability);
router.get('/centers', getActiveCenters);

// Admin management endpoints
router.get('/admin/service-areas', protect, authorize('ADMIN'), getAllServiceAreas);
router.post('/admin/service-areas', protect, authorize('ADMIN'), createServiceArea);
router.put('/admin/service-areas/:id', protect, authorize('ADMIN'), updateServiceArea);
router.delete('/admin/service-areas/:id', protect, authorize('ADMIN'), deleteServiceArea);

router.get('/admin/centers', protect, authorize('ADMIN'), getAllCentersAdmin);
router.post('/admin/centers', protect, authorize('ADMIN'), createCenter);
router.put('/admin/centers/:id', protect, authorize('ADMIN'), updateCenter);
router.delete('/admin/centers/:id', protect, authorize('ADMIN'), deleteCenter);

module.exports = router;