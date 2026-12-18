const User = require('../models/User');
const Worker = require('../models/Worker');
const DeliveryBoy = require('../models/DeliveryBoy');
const OtpVerification = require('../models/OtpVerification');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { generateToken, generateRefreshToken } = require('../utils/generateToken');

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar || '',
  addresses: user.addresses || [],
  updateHistory: user.updateHistory || []
});

// @desc    Register new user (customer or delivery partner)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role, address, lat, lng, vehicle, licenseNumber } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Please add all required fields' });
    }

    const requestedRole = role || 'user';
    if (requestedRole === 'worker') {
      return res.status(400).json({ message: 'Workers must register through the Worker KYC Registration form.' });
    }
    if (!['user', 'delivery'].includes(requestedRole)) {
      return res.status(400).json({ message: 'Invalid role selected for registration.' });
    }

    // Password strength check
    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long, contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = String(phone).trim();

    // Check if user exists
    const userExists = await User.findOne({ $or: [{ email: normalizedEmail }, { phone: normalizedPhone }] });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email or phone already exists' });
    }

    if (requestedRole === 'delivery' && (!vehicle || !licenseNumber || !String(licenseNumber).trim())) {
      return res.status(400).json({ message: 'Vehicle type and driving license number are required for delivery partners.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      role: requestedRole,
      addresses: address ? [{ label: 'Home', street: address, lat: Number(lat) || 0, lng: Number(lng) || 0 }] : []
    });

    if (requestedRole === 'delivery') {
      try {
        await DeliveryBoy.create({
          user: user._id,
          vehicle,
          licenseNumber: String(licenseNumber).trim().toUpperCase()
        });
      } catch (profileErr) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({ message: profileErr.message });
      }
    }

    const accessToken = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    await user.save();

    res.status(201).json({
      ...formatUserResponse(user),
      accessToken,
      refreshToken
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide both email and password' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });

    if (user && (await bcrypt.compare(password, user.password))) {
      const accessToken = generateToken(user._id);
      const refreshToken = generateRefreshToken(user._id);

      user.refreshToken = refreshToken;
      await user.save();

      res.json({
        ...formatUserResponse(user),
        accessToken,
        refreshToken
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Logout user / clear refresh token
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      const user = await User.findOne({ refreshToken });
      if (user) {
        user.refreshToken = '';
        await user.save();
      }
    }

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get new access token
// @route   POST /api/auth/refresh-token
// @access  Public
const refreshToken = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(401).json({ message: 'No refresh token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== token) {
      return res.status(403).json({ message: 'Invalid refresh token' });
    }

    const newAccessToken = generateToken(user._id);
    res.json({ accessToken: newAccessToken });
  } catch (error) {
    res.status(403).json({ message: 'Invalid or expired refresh token' });
  }
};

// @desc    Send OTP
// @route   POST /api/auth/send-otp
// @access  Public
const sendOtp = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: 'Please provide a phone number' });
    }

    // Generate a 6-digit random code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Upsert the OTP record
    await OtpVerification.findOneAndUpdate(
      { phone },
      { otp, isVerified: false, createdAt: new Date() },
      { upsert: true, new: true }
    );

    console.log(`[QuickFix OTP Service] Generated OTP for ${phone}: ${otp}`);

    // In a real application, we would call an SMS gateway (e.g., Twilio).
    // For local evaluation, we send it back in the response body so the UI can capture and display it.
    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      otp // Returning OTP for simulation in the demo client!
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ message: 'Please provide phone and OTP' });
    }

    const record = await OtpVerification.findOne({ phone });
    if (!record) {
      return res.status(400).json({ message: 'No OTP found or expired for this phone number' });
    }

    if (record.otp !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP. Please try again.' });
    }

    // Update record to verified
    record.isVerified = true;
    await record.save();

    res.status(200).json({
      success: true,
      message: 'Mobile number verified successfully!'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Register a new Worker (creates User + Worker profile)
// @route   POST /api/auth/register-worker
// @access  Public
const registerWorker = async (req, res) => {
  try {
    const {
      name,
      aadhaarName,
      panNumber,
      email,
      phone,
      password,
      profession,
      hourlyRate,
      termsAccepted,
      aadhaarPhoto,
      panPhoto
    } = req.body;

    // Validate all required fields
    if (!name || !aadhaarName || !panNumber || !email || !phone || !password || !profession || !hourlyRate) {
      return res.status(400).json({ message: 'Please fill in all required fields' });
    }

    // Password strength check
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!strongPasswordRegex.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long, contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
      });
    }

    if (!termsAccepted) {
      return res.status(400).json({ message: 'You must accept the Terms & Conditions to register' });
    }

    // Validate PAN format: 5 letters, 4 digits, 1 letter
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(panNumber.toUpperCase())) {
      return res.status(400).json({ message: 'Invalid PAN number format (e.g. ABCDE1234F)' });
    }

    const parsedRate = Number(hourlyRate);
    if (!Number.isFinite(parsedRate) || parsedRate < 100) {
      return res.status(400).json({ message: 'Hourly rate must be at least ₹100' });
    }

    // Check if email already registered
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = String(phone).trim();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    // Check if phone already registered
    const phoneExists = await User.findOne({ phone: normalizedPhone });
    if (phoneExists) {
      return res.status(400).json({ message: 'An account with this phone number already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User account with worker role
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      role: 'worker'
    });

    // Create linked Worker profile with uploaded photos
    let worker;
    try {
      worker = await Worker.create({
        user: user._id,
        aadhaarName: aadhaarName.trim(),
        panNumber: panNumber.toUpperCase().trim(),
        profession,
        hourlyRate: parsedRate,
        termsAccepted: true,
        termsAcceptedAt: new Date(),
        aadhaarPhoto: aadhaarPhoto || '',
        panPhoto: panPhoto || ''
      });
    } catch (workerErr) {
      await User.findByIdAndDelete(user._id);
      return res.status(400).json({ message: workerErr.message });
    }

    // Generate tokens
    const accessToken = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();

    res.status(201).json({
      ...formatUserResponse(user),
      workerId: worker._id,
      profession: worker.profession,
      accessToken,
      refreshToken
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update profile (Customer or Worker)
// @route   PUT /api/auth/update-profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, phone, address, lat, lng, profession, hourlyRate, avatar } = req.body;

    // Track update history on User
    const userUpdates = [];
    const fieldsToTrack = { name, phone };

    for (const [key, value] of Object.entries(fieldsToTrack)) {
      if (value !== undefined && value !== user[key]) {
        userUpdates.push({
          field: key,
          oldValue: String(user[key] || ''),
          newValue: String(value),
          updatedAt: new Date()
        });
        user[key] = value;
      }
    }

    if (avatar !== undefined && avatar !== user.avatar) {
      userUpdates.push({
        field: 'avatar',
        oldValue: user.avatar ? 'Chosen profile picture' : 'Default avatar',
        newValue: 'Updated profile picture',
        updatedAt: new Date()
      });
      user.avatar = avatar;
    }

    // Address updates
    if (address !== undefined) {
      const oldAddress = user.addresses && user.addresses.length > 0 ? user.addresses[0].street : '';
      if (address !== oldAddress) {
        userUpdates.push({
          field: 'address',
          oldValue: oldAddress,
          newValue: address,
          updatedAt: new Date()
        });
        user.addresses = [{
          label: 'Home',
          street: address,
          lat: Number(lat) || (user.addresses?.[0]?.lat) || 0,
          lng: Number(lng) || (user.addresses?.[0]?.lng) || 0
        }];
      }
    }

    if (userUpdates.length > 0) {
      user.updateHistory.push(...userUpdates);
    }
    await user.save();

    let workerDetails = null;

    if (user.role === 'worker') {
      const worker = await Worker.findOne({ user: user._id });
      if (worker) {
        const workerUpdates = [];
        if (profession !== undefined && profession !== worker.profession) {
          workerUpdates.push({
            field: 'profession',
            oldValue: worker.profession,
            newValue: profession,
            updatedAt: new Date()
          });
          worker.profession = profession;
        }
        if (hourlyRate !== undefined && Number(hourlyRate) !== worker.hourlyRate) {
          workerUpdates.push({
            field: 'hourlyRate',
            oldValue: String(worker.hourlyRate),
            newValue: String(hourlyRate),
            updatedAt: new Date()
          });
          worker.hourlyRate = Number(hourlyRate);
        }

        if (workerUpdates.length > 0) {
          worker.updateHistory.push(...workerUpdates);
          await worker.save();
        }
        workerDetails = worker;
      }
    }

    res.json({
      success: true,
      message: 'Profile updated successfully!',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        addresses: user.addresses,
        updateHistory: user.updateHistory
      },
      worker: workerDetails
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user & worker profile details
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let workerDetails = null;
    if (user.role === 'worker') {
      workerDetails = await Worker.findOne({ user: user._id });
    }

    res.json({
      success: true,
      user,
      worker: workerDetails
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  registerUser,
  registerWorker,
  loginUser,
  logoutUser,
  refreshToken,
  sendOtp,
  verifyOtp,
  updateProfile,
  getProfile
};

