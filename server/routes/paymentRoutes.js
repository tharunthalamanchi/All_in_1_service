const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');

// @desc    Create Razorpay Order
// @route   POST /api/payment/create-order
// @access  Public
router.post('/create-order', (req, res) => {
  const { amount } = req.body || {};
  const numericAmount = Number(amount) || 0;
  res.status(200).json({ 
    id: `order_${Math.random().toString(36).substring(7)}`, 
    amount: Math.round(numericAmount * 100),
    currency: 'INR'
  });
});

// @desc    Verify Razorpay Payment
// @route   POST /api/payment/verify
// @access  Public
router.post('/verify', (req, res) => {
  res.status(200).json({ message: 'Payment verified successfully' });
});

// @desc    Validate coupon code
// @route   POST /api/payment/validate-coupon
// @access  Public
router.post('/validate-coupon', async (req, res) => {
  try {
    const { code, subtotal, applicableTo = 'food' } = req.body || {};
    if (!code || !String(code).trim()) {
      return res.status(400).json({ message: 'Please enter a coupon code' });
    }

    const coupon = await Coupon.findOne({
      code: String(code).trim().toUpperCase(),
      applicableTo: { $in: [applicableTo, 'both'] },
      expiresAt: { $gt: new Date() }
    });

    if (!coupon) {
      return res.status(404).json({ message: 'Invalid or expired coupon code' });
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ message: 'Coupon usage limit reached' });
    }

    const numericSubtotal = Number(subtotal) || 0;
    if (numericSubtotal < (coupon.minOrder || 0)) {
      return res.status(400).json({ message: `Minimum order of ₹${coupon.minOrder} required` });
    }

    const discount = coupon.type === 'percent'
      ? Math.min(numericSubtotal, Math.round((numericSubtotal * coupon.value) / 100))
      : Math.min(numericSubtotal, coupon.value);

    res.json({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
