const express = require('express');
const router = express.Router();
const {
  getDeliveryProfile,
  toggleOnlineStatus,
  getAvailableOrders,
  acceptOrder,
  completeOrder,
  updateLocation
} = require('../controllers/deliveryController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/profile', protect, authorizeRoles('delivery', 'admin'), getDeliveryProfile);
router.put('/status', protect, authorizeRoles('delivery', 'admin'), toggleOnlineStatus);
router.get('/available-orders', protect, authorizeRoles('delivery', 'admin'), getAvailableOrders);
router.put('/accept/:orderId', protect, authorizeRoles('delivery', 'admin'), acceptOrder);
router.put('/complete/:orderId', protect, authorizeRoles('delivery', 'admin'), completeOrder);
router.put('/location', protect, authorizeRoles('delivery', 'admin'), updateLocation);

module.exports = router;
