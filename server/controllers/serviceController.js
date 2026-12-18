const mongoose = require('mongoose');
const Worker = require('../models/Worker');
const ServiceBooking = require('../models/ServiceBooking');

const VALID_BOOKING_STATUSES = ['Pending', 'Accepted', 'OnTheWay', 'InProgress', 'Completed', 'Cancelled'];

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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Worker not found' });
    }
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
    const { workerId, serviceType, description, scheduledAt, address, estimatedHours } = req.body;
    
    if (!workerId || !mongoose.Types.ObjectId.isValid(workerId)) {
      return res.status(400).json({ message: 'Valid worker ID is required.' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ message: 'Please describe the issue for the service booking.' });
    }
    if (!scheduledAt) {
      return res.status(400).json({ message: 'Scheduled date and time are required.' });
    }

    const bookingDate = new Date(scheduledAt);
    if (Number.isNaN(bookingDate.getTime())) {
      return res.status(400).json({ message: 'Invalid scheduled date or time.' });
    }

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return res.status(404).json({ message: 'Selected worker not found.' });
    }
    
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

    const hours = Math.max(1, Math.min(10, Number(estimatedHours) || 1));
    const totalAmount = (worker.hourlyRate || 400) * hours;

    // Generate a 4-digit OTP for job completion
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    const booking = await ServiceBooking.create({
      user: req.user._id,
      worker: workerId,
      serviceType: serviceType || worker.profession,
      description: String(description).trim(),
      scheduledAt: bookingDate,
      address,
      hoursWorked: hours,
      totalAmount,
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
      .populate({ path: 'worker', populate: { path: 'user', select: 'name phone avatar' } })
      .sort({ createdAt: -1 });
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
      .populate('user', 'name phone avatar')
      .populate('worker', 'hourlyRate profession')
      .sort({ createdAt: -1 });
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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    const { status, otp } = req.body || {};
    if (!VALID_BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid booking status' });
    }

    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (req.user.role === 'worker') {
      const worker = await Worker.findOne({ user: req.user._id });
      if (!worker || String(booking.worker) !== String(worker._id)) {
        return res.status(403).json({ message: 'Not authorized to update this booking' });
      }
    }

    const wasCompleted = booking.status === 'Completed';

    // OTP verification on 'Completed' status
    if (status === 'Completed') {
      if (!otp || String(booking.otp) !== String(otp).trim()) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }
      booking.paymentStatus = 'Paid';
    }

    booking.status = status;
    booking.statusHistory.push({ status });
    await booking.save();

    if (status === 'Completed' && !wasCompleted) {
      const worker = await Worker.findById(booking.worker);
      if (worker) {
        const earned = booking.totalAmount || (worker.hourlyRate * (booking.hoursWorked || 1));
        if (!booking.totalAmount) {
          booking.totalAmount = earned;
          await booking.save();
        }
        worker.completedJobs = (worker.completedJobs || 0) + 1;
        worker.earnings = (worker.earnings || 0) + earned;
        await worker.save();
      }
    }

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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid booking ID' });
    }
    const { rating, comment } = req.body || {};
    const parsedRating = Number(rating);
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const booking = await ServiceBooking.findById(req.params.id);

    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to review this booking' });
    }
    if (booking.status !== 'Completed') return res.status(400).json({ message: 'Can only review completed jobs' });
    if (booking.review && booking.review.rating) return res.status(400).json({ message: 'Already reviewed' });

    booking.review = { rating: parsedRating, comment };
    await booking.save();

    // Update worker average rating
    const worker = await Worker.findById(booking.worker);
    if (worker) {
      const numReviews = worker.numReviews + 1;
      const newRating = ((worker.rating * worker.numReviews) + parsedRating) / numReviews;
      worker.numReviews = numReviews;
      worker.rating = Number(newRating.toFixed(2));
      await worker.save();
    }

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
