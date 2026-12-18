const mongoose = require('mongoose');
const FoodOrder = require('../models/FoodOrder');
const DeliveryBoy = require('../models/DeliveryBoy');

const DEFAULT_DELIVERY_PROFILE = { vehicle: 'Bike', licenseNumber: 'TEMP' };
const UNASSIGNED_FILTER = [{ deliveryBoy: { $exists: false } }, { deliveryBoy: null }];

const ensureDeliveryBoy = async (userId) => {
  return DeliveryBoy.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, ...DEFAULT_DELIVERY_PROFILE } },
    { new: true, upsert: true, runValidators: true }
  );
};

// @desc    Get current delivery partner profile and active order
// @route   GET /api/delivery/profile
// @access  Private (Delivery)
const getDeliveryProfile = async (req, res) => {
  try {
    const deliveryBoy = await ensureDeliveryBoy(req.user._id);
    await deliveryBoy.populate({
      path: 'currentOrder',
      select: '-otp',
      populate: { path: 'restaurant', select: 'name location address' }
    });

    res.json({
      deliveryBoy,
      activeOrder: deliveryBoy.currentOrder || null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle delivery partner online/offline status
// @route   PUT /api/delivery/status
// @access  Private (Delivery)
const toggleOnlineStatus = async (req, res) => {
  try {
    const { isOnline } = req.body || {};
    if (typeof isOnline !== 'boolean') {
      return res.status(400).json({ message: 'isOnline must be a boolean' });
    }

    const deliveryBoy = await DeliveryBoy.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: { isOnline },
        $setOnInsert: { user: req.user._id, ...DEFAULT_DELIVERY_PROFILE }
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ message: 'Status updated', isOnline: deliveryBoy.isOnline, deliveryBoy });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get nearby available orders (placeholder logic for nearby)
// @route   GET /api/delivery/available-orders
// @access  Private (Delivery)
const getAvailableOrders = async (req, res) => {
  try {
    // In a real app, use geospatial queries based on delivery boy's current location
    const orders = await FoodOrder.find({
      status: { $in: ['Placed', 'Preparing'] },
      $or: UNASSIGNED_FILTER
    })
      .select('-otp')
      .populate('restaurant', 'name location address')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Accept an order
// @route   PUT /api/delivery/accept/:orderId
// @access  Private (Delivery)
const acceptOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    const deliveryBoy = await ensureDeliveryBoy(req.user._id);

    if (deliveryBoy.currentOrder) {
      return res.status(400).json({ message: 'You already have an active order' });
    }

    // Atomically claim the order; only transition Placed -> Confirmed so Preparing orders do not regress
    let order = await FoodOrder.findOneAndUpdate(
      { _id: orderId, status: 'Placed', $or: UNASSIGNED_FILTER },
      {
        $set: { deliveryBoy: req.user._id, status: 'Confirmed' },
        $push: { statusHistory: { status: 'Confirmed' } }
      },
      { new: true }
    )
      .select('-otp')
      .populate('restaurant', 'name location address');

    if (!order) {
      order = await FoodOrder.findOneAndUpdate(
        { _id: orderId, status: 'Preparing', $or: UNASSIGNED_FILTER },
        { $set: { deliveryBoy: req.user._id } },
        { new: true }
      )
        .select('-otp')
        .populate('restaurant', 'name location address');
    }

    if (!order) {
      const existingOrder = await FoodOrder.findById(orderId);
      if (!existingOrder) return res.status(404).json({ message: 'Order not found' });
      if (existingOrder.deliveryBoy) return res.status(400).json({ message: 'Order already accepted' });
      return res.status(400).json({ message: 'Order is not available for acceptance' });
    }

    deliveryBoy.currentOrder = order._id;
    await deliveryBoy.save();

    res.json({ message: 'Order accepted', order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify customer OTP and complete delivery
// @route   PUT /api/delivery/complete/:orderId
// @access  Private (Delivery)
const completeOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { otp } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    if (typeof otp !== 'string' || !otp.trim()) {
      return res.status(400).json({ message: 'Customer OTP is required' });
    }

    const existingOrder = await FoodOrder.findById(orderId);
    if (!existingOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!existingOrder.deliveryBoy || String(existingOrder.deliveryBoy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to complete this order' });
    }
    if (existingOrder.status === 'Delivered') {
      return res.status(400).json({ message: 'Order is already delivered' });
    }
    if (existingOrder.status === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot complete a cancelled order' });
    }
    if (existingOrder.otp !== otp.trim()) {
      return res.status(400).json({ message: 'Invalid OTP from customer.' });
    }

    const updateFields = { status: 'Delivered' };
    if (existingOrder.paymentMethod === 'Cash') {
      updateFields.paymentStatus = 'Paid';
    }

    const order = await FoodOrder.findOneAndUpdate(
      { _id: orderId, deliveryBoy: req.user._id, status: { $nin: ['Delivered', 'Cancelled'] } },
      {
        $set: updateFields,
        $push: { statusHistory: { status: 'Delivered' } }
      },
      { new: true }
    )
      .select('-otp')
      .populate('restaurant', 'name location address');

    if (!order) {
      return res.status(400).json({ message: 'Order could not be completed' });
    }

    const deliveryBoy = await DeliveryBoy.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: { currentOrder: null },
        $inc: { completedDeliveries: 1, earnings: order.deliveryFee || 0 },
        $setOnInsert: { user: req.user._id, ...DEFAULT_DELIVERY_PROFILE }
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ message: 'Order delivered successfully', order, deliveryBoy });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update live location
// @route   PUT /api/delivery/location
// @access  Private (Delivery)
const updateLocation = async (req, res) => {
  try {
    const { lat, lng } = req.body || {};
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (
      lat === undefined || lat === null || lat === '' ||
      lng === undefined || lng === null || lng === '' ||
      !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng) ||
      parsedLat < -90 || parsedLat > 90 ||
      parsedLng < -180 || parsedLng > 180
    ) {
      return res.status(400).json({ message: 'Valid lat and lng coordinates are required' });
    }

    await DeliveryBoy.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: { 'location.lat': parsedLat, 'location.lng': parsedLng },
        $setOnInsert: { user: req.user._id, ...DEFAULT_DELIVERY_PROFILE }
      },
      { new: true, upsert: true, runValidators: true }
    );
    res.json({ message: 'Location updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDeliveryProfile,
  toggleOnlineStatus,
  getAvailableOrders,
  acceptOrder,
  completeOrder,
  updateLocation
};
