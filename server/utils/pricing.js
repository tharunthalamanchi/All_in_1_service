const DEFAULT_DELIVERY_FEE = 50;
const DEFAULT_TAX_RATE = 0.05;

/**
 * Compute discount amount for a coupon against a given subtotal.
 * Throws an Error with `statusCode` if coupon constraints are not met.
 */
const calculateCouponDiscount = (coupon, subtotal, now = new Date()) => {
  if (!coupon) {
    const err = new Error('Invalid or expired coupon code');
    err.statusCode = 404;
    throw err;
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) {
    const err = new Error('Invalid or expired coupon code');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    const err = new Error('Coupon usage limit reached');
    err.statusCode = 400;
    throw err;
  }

  const numericSubtotal = Number(subtotal) || 0;
  if (numericSubtotal < (coupon.minOrder || 0)) {
    const err = new Error(`Minimum order of ₹${coupon.minOrder} required for this coupon`);
    err.statusCode = 400;
    throw err;
  }

  const rawDiscount = coupon.type === 'percent'
    ? Math.round((numericSubtotal * coupon.value) / 100)
    : coupon.value;

  return Math.max(0, Math.min(numericSubtotal, rawDiscount));
};

/**
 * Compute subtotal, discount, delivery fee, tax, and final total.
 */
const calculateOrderTotals = ({
  subtotal,
  discount = 0,
  deliveryFee = DEFAULT_DELIVERY_FEE,
  taxRate = DEFAULT_TAX_RATE
}) => {
  const numericSubtotal = Number(subtotal) || 0;
  const appliedDiscount = Math.max(0, Math.min(numericSubtotal, Number(discount) || 0));
  const taxableAmount = Math.max(0, numericSubtotal - appliedDiscount);
  const tax = Number((taxableAmount * taxRate).toFixed(2));
  const totalAmount = Number((taxableAmount + deliveryFee + tax).toFixed(2));

  return {
    subtotal: Number(numericSubtotal.toFixed(2)),
    discount: Number(appliedDiscount.toFixed(2)),
    deliveryFee,
    tax,
    totalAmount
  };
};

module.exports = {
  DEFAULT_DELIVERY_FEE,
  DEFAULT_TAX_RATE,
  calculateCouponDiscount,
  calculateOrderTotals
};
