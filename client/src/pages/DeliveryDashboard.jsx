import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { MapPin, Navigation, Package, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const formatAddress = (addr) => {
  if (!addr) return 'Address unavailable';
  if (typeof addr === 'string') return addr;
  return [addr.street, addr.city].filter(Boolean).join(', ') || 'Address unavailable';
};

const DeliveryDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [isOnline, setIsOnline] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [stats, setStats] = useState({ earnings: 0, completedDeliveries: 0 });
  const isAuthorized = Boolean(token && user && ['delivery', 'admin'].includes(user.role));

  const [loading, setLoading] = useState(() => isAuthorized);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [otpInput, setOtpInput] = useState('');

  const fetchAvailableOrders = useCallback(async () => {
    if (!isAuthorized) return;
    setOrdersLoading(true);
    try {
      const { data } = await axios.get('/api/delivery/available-orders');
      setAvailableOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch available orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const { data } = await axios.get('/api/delivery/profile');
        if (cancelled) return;
        setIsOnline(Boolean(data.deliveryBoy?.isOnline));
        setActiveOrder(data.activeOrder || null);
        setStats({
          earnings: data.deliveryBoy?.earnings ?? 0,
          completedDeliveries: data.deliveryBoy?.completedDeliveries ?? 0
        });
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load delivery profile.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized || !isOnline || activeOrder) return;
    let cancelled = false;

    const loadOrders = async () => {
      try {
        const { data } = await axios.get('/api/delivery/available-orders');
        if (!cancelled) {
          setAvailableOrders(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to fetch available orders.');
        }
      }
    };

    loadOrders();
    const poll = setInterval(loadOrders, 15000);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [isAuthorized, isOnline, activeOrder]);

  const handleToggleOnline = async () => {
    setError('');
    setSubmitting(true);
    try {
      const { data } = await axios.put('/api/delivery/status', { isOnline: !isOnline });
      setIsOnline(Boolean(data.isOnline));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update online status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccept = async (order) => {
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const { data } = await axios.put(`/api/delivery/accept/${order._id}`);
      setActiveOrder(data.order);
      setAvailableOrders((prev) => prev.filter((item) => item._id !== order._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept order.');
      fetchAvailableOrders();
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPickedUp = async () => {
    if (!activeOrder) return;
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const { data } = await axios.put(`/api/orders/food/${activeOrder._id}/status`, {
        status: 'PickedUp'
      });
      setActiveOrder((prev) => (prev ? { ...prev, status: data.status } : prev));
      setSuccessMessage('Order marked as Picked Up!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliver = async (e) => {
    e.preventDefault();
    if (!activeOrder) return;
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const { data } = await axios.put(`/api/delivery/complete/${activeOrder._id}`, {
        otp: otpInput.trim()
      });
      setActiveOrder(null);
      setOtpInput('');
      if (data.deliveryBoy) {
        setStats({
          earnings: data.deliveryBoy.earnings ?? stats.earnings,
          completedDeliveries: data.deliveryBoy.completedDeliveries ?? stats.completedDeliveries
        });
      }
      setSuccessMessage('Order delivered successfully!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to verify OTP and complete delivery.');
    } finally {
      setSubmitting(false);
    }
  };

  // Socket + backend location updates while an order is active
  useEffect(() => {
    if (!isOnline || !activeOrder?._id) return;

    const socket = io(SOCKET_URL);
    let simLat = activeOrder.restaurant?.location?.lat ?? 19.076;
    let simLng = activeOrder.restaurant?.location?.lng ?? 72.8777;

    const sendCoordinates = async (lat, lng) => {
      socket.emit('update_location', { roomId: activeOrder._id, lat, lng });
      try {
        await axios.put('/api/delivery/location', { lat, lng });
      } catch {
        // Location persistence is best-effort while socket updates continue
      }
    };

    const tickLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => sendCoordinates(pos.coords.latitude, pos.coords.longitude),
          () => {
            simLat += 0.001;
            simLng += 0.001;
            sendCoordinates(simLat, simLng);
          },
          { enableHighAccuracy: true, timeout: 4000 }
        );
      } else {
        simLat += 0.001;
        simLng += 0.001;
        sendCoordinates(simLat, simLng);
      }
    };

    tickLocation();
    const interval = setInterval(tickLocation, 5000);

    return () => {
      clearInterval(interval);
      socket.disconnect();
    };
  }, [isOnline, activeOrder]);

  if (!isAuthorized) {
    return (
      <div className="pt-28 pb-20 px-6 max-w-xl mx-auto text-center">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-lg">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Delivery Partner Access Required</h2>
          <p className="text-gray-600 mb-6">Please sign in with a delivery partner account to view and accept orders.</p>
          <Link to="/login" className="inline-block bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-gray-800 transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-6 max-w-5xl mx-auto flex flex-col md:flex-row gap-8 min-h-[85vh]">

      {/* Sidebar Controls */}
      <div className="w-full md:w-80 shrink-0">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-lg mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-bold text-xl">Status</h2>
            <button
              onClick={handleToggleOnline}
              disabled={loading || submitting}
              aria-label="Toggle online status"
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors disabled:opacity-60 ${isOnline ? 'bg-green-500' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${isOnline ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="bg-gray-50 rounded-2xl p-4 text-center">
            <p className="text-gray-500 text-sm mb-1">Total Earnings</p>
            <h3 className="text-3xl font-extrabold text-gray-900">₹{stats.earnings}</h3>
            <p className="text-green-600 font-bold text-sm mt-2 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> {stats.completedDeliveries} Deliveries
            </p>
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-grow">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="h-64 flex items-center justify-center text-gray-500 font-semibold">
            Loading delivery dashboard...
          </div>
        ) : !isOnline ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 p-10 text-center">
            <Package className="w-20 h-20 mb-4 opacity-50" />
            <h2 className="text-2xl font-bold mb-2">You are Offline</h2>
            <p>Toggle your status to online to start receiving delivery requests in your area.</p>
          </div>
        ) : activeOrder ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-primary-200 overflow-hidden shadow-xl shadow-primary-100/50"
          >
            {/* Map area */}
            <div className="h-64 bg-blue-50 flex items-center justify-center relative">
              <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/cubes.png")' }}></div>
              <div className="relative z-10 flex flex-col items-center">
                <Navigation className="w-12 h-12 text-primary-600 mb-2" />
                <span className="font-bold text-primary-800 bg-white px-4 py-2 rounded-full shadow-md">Live Tracking Active</span>
              </div>
            </div>

            <div className="p-8">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Order #{activeOrder._id.slice(-6).toUpperCase()}</h2>
                  <p className="text-primary-600 font-bold">Payout: ₹{activeOrder.deliveryFee ?? 0}</p>
                </div>
                <span className="bg-yellow-100 text-yellow-700 font-bold px-4 py-2 rounded-full text-sm animate-pulse">{activeOrder.status}</span>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex gap-4">
                  <div className="mt-1"><Package className="w-6 h-6 text-gray-400" /></div>
                  <div>
                    <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Pickup</p>
                    <p className="font-bold">{activeOrder.restaurant?.name || 'Restaurant'}</p>
                    <p className="text-gray-600 text-sm">{formatAddress(activeOrder.restaurant?.address)}</p>
                  </div>
                </div>

                <div className="w-0.5 h-6 bg-gray-200 ml-3"></div>

                <div className="flex gap-4">
                  <div className="mt-1"><MapPin className="w-6 h-6 text-primary-500" /></div>
                  <div>
                    <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Dropoff</p>
                    <p className="font-bold text-gray-900">{formatAddress(activeOrder.deliveryAddress)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200 space-y-4">
                {['Confirmed', 'Preparing'].includes(activeOrder.status) && (
                  <button
                    type="button"
                    onClick={handleMarkPickedUp}
                    disabled={submitting}
                    className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    Mark Order as Picked Up
                  </button>
                )}
                <h3 className="font-bold text-center">Complete Delivery</h3>
                <form onSubmit={handleDeliver} className="flex gap-3">
                  <input type="text" placeholder="Enter Customer OTP" maxLength="4" required value={otpInput} onChange={e => setOtpInput(e.target.value)}
                    className="flex-grow px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-primary-500 text-center font-mono font-bold text-xl tracking-widest outline-none" />
                  <button type="submit" disabled={submitting} className="bg-primary-600 hover:bg-primary-700 text-white px-6 rounded-xl font-bold transition-colors disabled:opacity-60">
                    {submitting ? 'Verifying...' : 'Verify'}
                  </button>
                </form>
              </div>
            </div>
          </motion.div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Nearby Orders</h2>
              <button
                onClick={fetchAvailableOrders}
                disabled={ordersLoading}
                className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 bg-white border border-gray-200 px-4 py-2 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${ordersLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {availableOrders.length === 0 ? (
              <div className="bg-white p-10 rounded-3xl border border-gray-100 text-center text-gray-500">
                {ordersLoading ? 'Checking for available orders...' : 'No available orders right now. Stay online to receive new requests.'}
              </div>
            ) : (
              <div className="space-y-4">
                {availableOrders.map((order, idx) => (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={order._id}
                    className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row justify-between items-center gap-4"
                  >
                    <div className="w-full md:w-auto">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-lg">{order.restaurant?.name || 'Restaurant'}</span>
                        <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full">{order.status}</span>
                      </div>
                      <div className="text-sm text-gray-600">
                        <span className="font-medium text-gray-900">Pickup:</span> {formatAddress(order.restaurant?.address)} <br />
                        <span className="font-medium text-gray-900">Drop:</span> {formatAddress(order.deliveryAddress)}
                      </div>
                    </div>

                    <div className="w-full md:w-auto flex md:flex-col items-center justify-between md:items-end gap-4">
                      <div className="text-xl font-extrabold text-green-600">₹{order.deliveryFee ?? 0}</div>
                      <button
                        onClick={() => handleAccept(order)}
                        disabled={submitting}
                        className="bg-gray-900 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-gray-800 transition-colors w-full md:w-auto disabled:opacity-60"
                      >
                        Accept
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryDashboard;
