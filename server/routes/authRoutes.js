const express = require('express');
const router = express.Router();
const {
  registerUser,
  registerWorker,
  loginUser,
  logoutUser,
  refreshToken,
  sendOtp,
  verifyOtp,
  updateProfile,
  getProfile
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/register-worker', registerWorker);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh-token', refreshToken);
router.put('/update-profile', protect, updateProfile);
router.get('/profile', protect, getProfile);

// OTP routes (placeholders)
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);

module.exports = router;
