const mongoose = require('mongoose');

const otpVerificationSchema = new mongoose.Schema({
  phone: { 
    type: String, 
    required: true, 
    unique: true 
  },
  otp: { 
    type: String, 
    required: true 
  },
  isVerified: { 
    type: Boolean, 
    default: false 
  },
  createdAt: { 
    type: Date, 
    default: Date.now, 
    expires: 300 // Auto-deletes in 5 minutes (300 seconds)
  }
});

module.exports = mongoose.model('OtpVerification', otpVerificationSchema);
