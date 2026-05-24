const express = require('express');
const router = express.Router();
const {
  getStats,
  getWorkersAdmin,
  getRestaurantsAdmin,
  verifyWorker,
  approveRestaurant,
  createCoupon,
  simulateActivity,
  updateWorkerStatus,
  autoVerifyWorker
} = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('admin')); // Apply to all admin routes

router.get('/stats', getStats);
router.get('/workers', getWorkersAdmin);
router.get('/restaurants', getRestaurantsAdmin);
router.put('/workers/:id/verify', verifyWorker);
router.put('/workers/:id/status', updateWorkerStatus);
router.put('/workers/:id/auto-verify', autoVerifyWorker);
router.put('/restaurants/:id/approve', approveRestaurant);
router.post('/coupons', createCoupon);
router.post('/simulate', simulateActivity);

module.exports = router;
