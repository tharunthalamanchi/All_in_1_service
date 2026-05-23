const User = require('../models/User');
const Worker = require('../models/Worker');
const Restaurant = require('../models/Restaurant');
const ServiceBooking = require('../models/ServiceBooking');
const FoodOrder = require('../models/FoodOrder');
const Coupon = require('../models/Coupon');

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getStats = async (req, res) => {
  try {
    const users = await User.countDocuments();
    const workers = await Worker.countDocuments();
    const activeBookings = await ServiceBooking.countDocuments({ status: 'InProgress' });
    const liveOrders = await FoodOrder.countDocuments({ status: { $in: ['Preparing', 'PickedUp'] } });

    res.json({
      totalUsers: users,
      totalWorkers: workers,
      activeBookings,
      liveOrders,
      revenue: 54320 // placeholder
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all workers
// @route   GET /api/admin/workers
// @access  Private (Admin)
const getWorkersAdmin = async (req, res) => {
  try {
    const workers = await Worker.find({}).populate('user', 'name email phone');
    res.json(workers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all restaurants
// @route   GET /api/admin/restaurants
// @access  Private (Admin)
const getRestaurantsAdmin = async (req, res) => {
  try {
    const restaurants = await Restaurant.find({});
    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const verifyWorker = async (req, res) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    
    worker.isVerified = !worker.isVerified;
    await worker.save();
    res.json({ message: `Worker ${worker.isVerified ? 'verified' : 'unverified'} successfully`, worker });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Approve a restaurant
// @route   PUT /api/admin/restaurants/:id/approve
// @access  Private (Admin)
const approveRestaurant = async (req, res) => {
  try {
    // We didn't add an isApproved field in Restaurant model earlier, but let's toggle isOpen for demo
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) return res.status(404).json({ message: 'Restaurant not found' });
    
    restaurant.isOpen = true;
    await restaurant.save();
    res.json({ message: 'Restaurant approved/opened', restaurant });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a coupon
// @route   POST /api/admin/coupons
// @access  Private (Admin)
const createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getStats,
  getWorkersAdmin,
  getRestaurantsAdmin,
  verifyWorker,
  approveRestaurant,
  createCoupon
};
