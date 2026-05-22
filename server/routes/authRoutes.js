const express = require('express');
const router = express.Router();
const {
  registerUser,
  registerWorker,
  loginUser,
  logoutUser,
  refreshToken,
  sendOtp,
  verifyOtp
} = require('../controllers/authController');

router.post('/register', registerUser);
router.post('/register-worker', registerWorker);
router.post('/login', loginUser);
router.post('/logout', logoutUser);
router.post('/refresh-token', refreshToken);

// OTP routes (placeholders)
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);

module.exports = router;
