const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const FoodOrder = require('../models/FoodOrder');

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
    const { restaurantId, items, deliveryAddress, paymentMethod } = req.body;
    
    // Calculate totals based on items (in a real app, fetch prices from DB to avoid client tampering)
    let subtotal = 0;
    for (let item of items) {
       subtotal += (item.price * item.qty);
    }
    const deliveryFee = 50; // Flat fee for demo
    const tax = subtotal * 0.05; // 5% tax
    const totalAmount = subtotal + deliveryFee + tax;

    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const order = await FoodOrder.create({
      user: req.user._id,
      restaurant: restaurantId,
      items,
      deliveryAddress,
      subtotal,
      deliveryFee,
      tax,
      totalAmount,
      paymentMethod,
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
      .populate('restaurant', 'name image address')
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
    const order = await FoodOrder.findById(req.params.id)
      .populate('restaurant', 'name location address')
      .populate('items.foodItem', 'name image isVeg')
      .populate('deliveryBoy', 'name phone vehicle');

    if (!order) return res.status(404).json({ message: 'Order not found' });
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
    const { status, otp } = req.body;
    const order = await FoodOrder.findById(req.params.id);

    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (status === 'Delivered') {
      if (order.otp !== otp) {
        return res.status(400).json({ message: 'Invalid OTP' });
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
    const { rating, comment } = req.body;
    const order = await FoodOrder.findById(req.params.id);

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.status !== 'Delivered') return res.status(400).json({ message: 'Can only review delivered orders' });
    if (order.review && order.review.rating) return res.status(400).json({ message: 'Already reviewed' });

    order.review = { rating, comment };
    await order.save();

    // Update restaurant average rating logic...
    const resId = order.restaurant;
    // For brevity, similar logic to worker rating update
    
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
