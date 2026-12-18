import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Tag, MapPin, CreditCard, ShoppingBag, ArrowLeft } from 'lucide-react';

const CartCheckout = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [cartData] = useState(() => {
    try {
      const saved = localStorage.getItem('cart');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [addressText, setAddressText] = useState(user?.addresses?.[0]?.street || '');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const subtotal = cartData && cartData.items ? cartData.items.reduce((sum, item) => sum + (item.price * item.qty), 0) : 0;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const deliveryFee = subtotal > 0 ? 50 : 0;
  const tax = Number(((subtotal - discount) * 0.05).toFixed(2));
  const total = Number((subtotal - discount + deliveryFee + tax).toFixed(2));

  const handleApplyCoupon = async () => {
    setCouponMessage('');
    if (!couponInput.trim()) return;
    try {
      const { data } = await axios.post('/api/payment/validate-coupon', {
        code: couponInput.trim(),
        subtotal,
        applicableTo: 'food'
      });
      setAppliedCoupon(data);
      setCouponMessage(`Applied ${data.code}: -₹${data.discount}`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMessage(err.response?.data?.message || 'Invalid coupon code');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please sign in to place an order.');
      navigate('/login');
      return;
    }
    if (!cartData || !cartData.items || cartData.items.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const itemsPayload = cartData.items.map(item => ({
        foodItem: item.foodItem,
        qty: item.qty,
        price: item.price
      }));

      const res = await axios.post('/api/orders/food', {
        restaurantId: cartData.restaurantId,
        items: itemsPayload,
        couponCode: appliedCoupon?.code || undefined,
        deliveryAddress: {
          street: addressText,
          city: user?.addresses?.[0]?.city || 'Bengaluru',
          lat: user?.addresses?.[0]?.lat || 12.9716,
          lng: user?.addresses?.[0]?.lng || 77.5946
        },
        paymentMethod: paymentMethod === 'online' ? 'Online' : 'Cash'
      });

      localStorage.removeItem('cart');
      setLoading(false);
      navigate(`/food/track/${res.data._id}`);
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to place the order. Please try again.');
    }
  };

  if (!cartData || !cartData.items || cartData.items.length === 0) {
    return (
      <div className="pt-32 pb-24 px-6 max-w-lg mx-auto text-center">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <ShoppingBag className="w-10 h-10 text-gray-400" />
        </div>
        <h1 className="text-3xl font-display font-extrabold mb-4 text-gray-900">Your Cart is Empty</h1>
        <p className="text-gray-500 mb-8 max-w-sm mx-auto">Add some mouth-watering dishes from your favorite restaurants before heading to checkout.</p>
        <Link to="/food" className="inline-flex items-center gap-2 px-6 py-3.5 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold transition-all shadow-md active:scale-95 text-sm">
          <ArrowLeft className="w-4 h-4" /> Browse Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-6 max-w-4xl mx-auto flex flex-col md:flex-row gap-8">
      {/* Checkout Form */}
      <div className="flex-grow">
        <h1 className="text-3xl font-display font-extrabold mb-8">Checkout</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl">
            ⚠️ {error}
          </div>
        )}

        <form id="checkout-form" onSubmit={handleCheckout} className="space-y-8">
          {/* Address */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><MapPin className="text-primary-600" /> Delivery Address</h2>
            <textarea
              required
              rows="3"
              value={addressText}
              disabled={loading}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Enter complete address..."
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 font-medium"
            />
          </div>

          {/* Payment */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><CreditCard className="text-primary-600" /> Payment Method</h2>
            <div className="space-y-3">
              <label className="flex items-center gap-3 p-4 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="payment"
                  value="online"
                  checked={paymentMethod === 'online'}
                  disabled={loading}
                  onChange={() => setPaymentMethod('online')}
                  className="w-5 h-5 text-primary-600 focus:ring-primary-500 cursor-pointer"
                />
                <span className="font-bold text-gray-700">Pay Online (Razorpay / Cards)</span>
              </label>
              <label className="flex items-center gap-3 p-4 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  disabled={loading}
                  onChange={() => setPaymentMethod('cod')}
                  className="w-5 h-5 text-primary-600 focus:ring-primary-500 cursor-pointer"
                />
                <span className="font-bold text-gray-700">Cash on Delivery</span>
              </label>
            </div>
          </div>
        </form>
      </div>

      {/* Order Summary */}
      <div className="w-full md:w-96 shrink-0">
        <div className="bg-gray-900 text-white rounded-3xl p-6 shadow-xl sticky top-28">
          <h2 className="text-xl font-bold mb-4">Order Summary</h2>

          {/* Cart Item breakdown */}
          <div className="space-y-2 mb-4 max-h-48 overflow-y-auto pr-1 border-b border-gray-800 pb-4">
            {cartData.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs font-semibold text-gray-400">
                <span>{item.name} <span className="text-gray-500">x{item.qty}</span></span>
                <span>₹{item.price * item.qty}</span>
              </div>
            ))}
          </div>

          <div className="space-y-3 text-sm text-gray-300 border-b border-gray-800 pb-4 mb-4">
            <div className="flex justify-between">
              <span>Item Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Coupon Discount</span>
                <span>-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>₹{deliveryFee}</span>
            </div>
            <div className="flex justify-between">
              <span>Taxes (5%)</span>
              <span>₹{tax}</span>
            </div>
          </div>

          <div className="flex justify-between text-xl font-extrabold mb-6">
            <span>Total</span>
            <span className="text-primary-400">₹{total}</span>
          </div>

          <div className="mb-6">
            <div className="flex gap-2 relative">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon Code (e.g. QUICK50)"
                className="flex-grow pl-10 pr-3 py-3 rounded-xl bg-gray-800 border border-gray-700 text-white focus:outline-none focus:border-primary-500 text-sm font-semibold uppercase"
              />
              <Tag className="absolute left-3 top-3.5 w-5 h-5 text-gray-500" />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="px-4 py-3 rounded-xl bg-gray-700 hover:bg-gray-600 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMessage && (
              <p className={`text-xs mt-2 font-semibold ${appliedCoupon ? 'text-emerald-400' : 'text-amber-400'}`}>
                {couponMessage}
              </p>
            )}
          </div>

          <button
            form="checkout-form"
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-primary-600 hover:bg-primary-500 text-white rounded-2xl font-bold text-lg transition-all shadow-lg shadow-primary-600/30 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Processing...' : 'Place Order'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartCheckout;
