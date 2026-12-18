const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const FoodOrder = require('../models/FoodOrder');
const Coupon = require('../models/Coupon');

const VALID_ORDER_STATUSES = ['Placed', 'Confirmed', 'Preparing', 'PickedUp', 'Delivered', 'Cancelled'];

// @desc    Get all restaurants with optional filters
// @route   GET /api/restaurants
// @access  Public
const getRestaurants = async (req, res) => {
  try {
    const { city, cuisine, search, rating } = req.query;

    let query = {};
    if (city) query['address.city'] = { $regex: city, $options: 'i' };
    if (cuisine) query.cuisines = { $in: [new RegExp(cuisine, 'i')] };
    if (search) query.name = { $regex: search, $options: 'i' };
    if (rating) query.rating = { $gte: Number(rating) };

    const restaurants = await Restaurant.find(query);
    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single restaurant by ID
// @route   GET /api/restaurants/:id
// @access  Public
const getRestaurantById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found' });
    res.json(restaurant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get restaurant menu
// @route   GET /api/restaurants/:id/menu
// @access  Public
const getRestaurantMenu = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    const menu = await FoodItem.find({ restaurant: req.params.id });
    res.json(menu);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Place a food order
// @route   POST /api/orders/food
// @access  Private (User)
const placeFoodOrder = async (req, res) => {
  try {
    const { restaurantId, items, deliveryAddress, paymentMethod, couponCode } = req.body || {};

    if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ message: 'Valid restaurant ID is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Order must contain at least one item' });
    }
    if (!['Cash', 'Online'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Valid payment method (Cash or Online) is required' });
    }
    if (!deliveryAddress || !deliveryAddress.street || !String(deliveryAddress.street).trim()) {
      return res.status(400).json({ message: 'Delivery address is required' });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }
    if (!restaurant.isOpen) {
      return res.status(400).json({ message: 'Restaurant is currently closed' });
    }

    // Fetch authoritative prices from DB when available
    const itemIds = items.map(i => i.foodItem).filter(id => mongoose.Types.ObjectId.isValid(id));
    const dbFoodItems = await FoodItem.find({ _id: { $in: itemIds }, restaurant: restaurantId });
    const foodMap = new Map(dbFoodItems.map(fi => [String(fi._id), fi]));

    let subtotal = 0;
    const normalizedItems = [];
    for (const item of items) {
      const qty = Number(item.qty);
      if (!Number.isFinite(qty) || qty < 1) {
        return res.status(400).json({ message: 'Each item must have a positive quantity' });
      }
      const dbItem = foodMap.get(String(item.foodItem));
      if (!dbItem) {
        return res.status(400).json({ message: 'Invalid food item in cart' });
      }
      const unitPrice = dbItem.discountPrice || dbItem.price;
      subtotal += unitPrice * qty;
      normalizedItems.push({
        foodItem: dbItem._id,
        qty,
        price: unitPrice
      });
    }

    let discount = 0;
    if (couponCode && String(couponCode).trim()) {
      const coupon = await Coupon.findOne({
        code: String(couponCode).trim().toUpperCase(),
        applicableTo: { $in: ['food', 'both'] },
        expiresAt: { $gt: new Date() }
      });
      if (!coupon) {
        return res.status(400).json({ message: 'Invalid or expired coupon code' });
      }
      if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({ message: 'Coupon usage limit reached' });
      }
      if (subtotal < (coupon.minOrder || 0)) {
        return res.status(400).json({ message: `Minimum order of ₹${coupon.minOrder} required for this coupon` });
      }
      discount = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
      discount = Math.min(discount, subtotal);
      coupon.usedCount += 1;
      await coupon.save();
    }

    const deliveryFee = 50;
    const tax = Number(((subtotal - discount) * 0.05).toFixed(2));
    const totalAmount = Number((subtotal - discount + deliveryFee + tax).toFixed(2));

    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const order = await FoodOrder.create({
      user: req.user._id,
      restaurant: restaurantId,
      items: normalizedItems,
      deliveryAddress,
      subtotal,
      deliveryFee,
      tax,
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'Online' ? 'Paid' : 'Pending',
      otp,
      statusHistory: [{ status: 'Placed' }]
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user's food orders
// @route   GET /api/orders/food/my
// @access  Private (User)
const getUserOrders = async (req, res) => {
  try {
    const orders = await FoodOrder.find({ user: req.user._id })
      .populate('restaurant', 'name images address')
      .populate('items.foodItem', 'name')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/food/:id
// @access  Private
const getOrderById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = await FoodOrder.findById(req.params.id)
      .populate('restaurant', 'name location address avgDeliveryTime')
      .populate('items.foodItem', 'name image isVeg')
      .populate('deliveryBoy', 'name phone');

    if (!order) return res.status(404).json({ message: 'Order not found' });

    const isOwner = String(order.user) === String(req.user._id);
    const isDriver = order.deliveryBoy && String(order.deliveryBoy._id) === String(req.user._id);
    if (!isOwner && !isDriver && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/food/:id/status
// @access  Private
const updateOrderStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    const { status, otp } = req.body || {};
    if (!VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await FoodOrder.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (req.user.role === 'delivery' && String(order.deliveryBoy) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to update this order' });
    }

    if (status === 'Delivered') {
      if (!otp || String(order.otp) !== String(otp).trim()) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }
      if (order.paymentMethod === 'Cash') {
        order.paymentStatus = 'Paid';
      }
    }

    order.status = status;
    order.statusHistory.push({ status });
    await order.save();

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add review for food order
// @route   POST /api/orders/food/:id/review
// @access  Private (User)
const addFoodReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }
    const { rating, comment } = req.body || {};
    const parsedRating = Number(rating);
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const order = await FoodOrder.findById(req.params.id);

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to review this order' });
    }
    if (order.status !== 'Delivered') return res.status(400).json({ message: 'Can only review delivered orders' });
    if (order.review && order.review.rating) return res.status(400).json({ message: 'Already reviewed' });

    order.review = { rating: parsedRating, comment };
    await order.save();

    const restaurant = await Restaurant.findById(order.restaurant);
    if (restaurant) {
      const prevReviews = restaurant.numReviews || 0;
      const newNumReviews = prevReviews + 1;
      const newRating = ((restaurant.rating * prevReviews) + parsedRating) / newNumReviews;
      restaurant.numReviews = newNumReviews;
      restaurant.rating = Number(newRating.toFixed(2));
      await restaurant.save();
    }

    res.json({ message: 'Review added' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getRestaurants,
  getRestaurantById,
  getRestaurantMenu,
  placeFoodOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
  addFoodReview
};
