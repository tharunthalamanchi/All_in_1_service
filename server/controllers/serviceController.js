const Worker = require('../models/Worker');
const ServiceBooking = require('../models/ServiceBooking');

// @desc    Get all workers with optional filters
// @route   GET /api/workers
// @access  Public
const getWorkers = async (req, res) => {
  try {
    const { profession, city, available, rating } = req.query;
    
    let query = {};
    if (profession) query.profession = profession;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (available === 'true') query['availability.isAvailable'] = true;
    if (rating) query.rating = { $gte: Number(rating) };

    const workers = await Worker.find(query).populate('user', 'name avatar');
    res.json(workers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single worker by ID
// @route   GET /api/workers/:id
// @access  Public
const getWorkerById = async (req, res) => {
  try {
    const worker = await Worker.findById(req.params.id).populate('user', 'name avatar phone');
    if (!worker) return res.status(404).json({ message: 'Worker not found' });
    res.json(worker);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a service booking
// @route   POST /api/bookings/service
// @access  Private (User)
const createServiceBooking = async (req, res) => {
  try {
    const { workerId, serviceType, description, scheduledAt, address } = req.body;
    
    if (!scheduledAt) {
      return res.status(400).json({ message: 'Scheduled date and time are required.' });
    }

    const bookingDate = new Date(scheduledAt);
    
    // Calculate boundaries for the scheduled day
    const startOfDay = new Date(bookingDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(bookingDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Calculate boundaries for the scheduled calendar month
    const startOfMonth = new Date(bookingDate.getFullYear(), bookingDate.getMonth(), 1);
    const endOfMonth = new Date(bookingDate.getFullYear(), bookingDate.getMonth() + 1, 0, 23, 59, 59, 999);

    // 1. Customer cannot book the same worker twice in a single day
    const duplicateBooking = await ServiceBooking.findOne({
      user: req.user._id,
      worker: workerId,
      scheduledAt: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'Cancelled' }
    });

    if (duplicateBooking) {
      return res.status(400).json({ message: 'You have already booked this worker today. Please choose another worker.' });
    }

    // 2. Worker has a limit of 3 works per day
    const dailyBookingsCount = await ServiceBooking.countDocuments({
      worker: workerId,
      scheduledAt: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'Cancelled' }
    });

    if (dailyBookingsCount >= 3) {
      return res.status(400).json({ message: 'The services for this worker today is over, please choose another worker.' });
    }

    // 3. Worker has a limit of 15 works per month
    const monthlyBookingsCount = await ServiceBooking.countDocuments({
      worker: workerId,
      scheduledAt: { $gte: startOfMonth, $lte: endOfMonth },
      status: { $ne: 'Cancelled' }
    });

    if (monthlyBookingsCount >= 15) {
      return res.status(400).json({ message: 'This worker has reached their limit of 15 works for this month. Please choose another worker.' });
    }

    // Generate a 4-digit OTP for job completion
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const booking = await ServiceBooking.create({
      user: req.user._id,
      worker: workerId,
      serviceType,
      description,
      scheduledAt,
      address,
      otp,
      statusHistory: [{ status: 'Pending' }]
    });

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in user's bookings
// @route   GET /api/bookings/service/my
// @access  Private
const getUserBookings = async (req, res) => {
  try {
    const bookings = await ServiceBooking.find({ user: req.user._id })
      .populate({ path: 'worker', populate: { path: 'user', select: 'name phone avatar' } });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged in worker's jobs
// @route   GET /api/bookings/service/worker-jobs
// @access  Private (Worker)
const getWorkerJobs = async (req, res) => {
  try {
    const worker = await Worker.findOne({ user: req.user._id });
    if (!worker) return res.status(404).json({ message: 'Worker profile not found' });

    const jobs = await ServiceBooking.find({ worker: worker._id })
      .populate('user', 'name phone avatar');
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update booking status (worker updates it)
// @route   PUT /api/bookings/service/:id/status
// @access  Private (Worker)
const updateBookingStatus = async (req, res) => {
  try {
    const { status, otp } = req.body;
    const booking = await ServiceBooking.findById(req.params.id);

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    // OTP verification on 'Completed' status
    if (status === 'Completed') {
      if (booking.otp !== otp) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }
    }

    booking.status = status;
    booking.statusHistory.push({ status });
    await booking.save();

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add review for service
// @route   POST /api/bookings/service/:id/review
// @access  Private (User)
const addServiceReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const booking = await ServiceBooking.findById(req.params.id);

    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status !== 'Completed') return res.status(400).json({ message: 'Can only review completed jobs' });
    if (booking.review && booking.review.rating) return res.status(400).json({ message: 'Already reviewed' });

    booking.review = { rating, comment };
    await booking.save();

    // Update worker average rating
    const worker = await Worker.findById(booking.worker);
    const numReviews = worker.numReviews + 1;
    const newRating = ((worker.rating * worker.numReviews) + Number(rating)) / numReviews;
    
    worker.numReviews = numReviews;
    worker.rating = newRating;
    await worker.save();

    res.json({ message: 'Review added' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getWorkers,
  getWorkerById,
  createServiceBooking,
  getUserBookings,
  getWorkerJobs,
  updateBookingStatus,
  addServiceReview
};
