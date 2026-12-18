import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import io from 'socket.io-client';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Navigation, Clock, ShieldCheck, MapPin, ArrowLeft, Loader } from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const TrackOrder = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [driverLocation, setDriverLocation] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const fetchOrder = async () => {
      try {
        const { data } = await axios.get(`/api/orders/food/${orderId}`);
        if (!cancelled) setOrder(data);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Unable to load order tracking details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchOrder();

    const socket = io(SOCKET_URL);
    socket.emit('join_tracking_room', orderId);
    socket.on('location_updated', (data) => {
      setDriverLocation(data);
    });

    return () => {
      cancelled = true;
      socket.disconnect();
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="pt-32 pb-20 px-6 flex flex-col items-center justify-center text-gray-400">
        <Loader className="w-10 h-10 text-primary-500 animate-spin mb-4" />
        <p className="font-semibold text-gray-500">Connecting to live order tracking...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="pt-32 pb-20 px-6 max-w-lg mx-auto text-center">
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Unavailable</h2>
          <p className="text-gray-500 mb-6">{error || 'Could not find this order.'}</p>
          <Link to="/account" className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold">
            <ArrowLeft className="w-4 h-4" /> Back to My Account
          </Link>
        </div>
      </div>
    );
  }

  const driverName = order.deliveryBoy?.name || 'Assigning Delivery Partner...';
  const etaMins = order.restaurant?.avgDeliveryTime || 20;

  return (
    <div className="pt-24 pb-20 px-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-3xl font-display font-extrabold flex items-center gap-2">
          <Navigation className="text-primary-600" /> Live Tracking
        </h1>
        <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-primary-50 text-primary-700 border border-primary-200">
          Status: {order.status}
        </span>
      </div>
      <p className="text-gray-500 mb-8 font-mono bg-gray-100 px-3 py-1 inline-block rounded-lg">
        Order #{orderId} • {order.restaurant?.name || 'Restaurant'}
      </p>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-gray-100/50 overflow-hidden mb-8">
        {/* Map Placeholder */}
        <div className="h-80 bg-gray-100 relative flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/cubes.png")' }}></div>

          {!driverLocation ? (
            <div className="relative z-10 flex flex-col items-center animate-pulse">
              <Navigation className="w-12 h-12 text-gray-400 mb-2" />
              <span className="font-bold text-gray-500">
                {order.status === 'Delivered' ? 'Order Delivered!' : 'Waiting for driver location...'}
              </span>
            </div>
          ) : (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="relative z-10 flex flex-col items-center"
            >
              <div className="bg-primary-600 text-white p-3 rounded-full shadow-lg shadow-primary-600/40 relative">
                <span className="absolute -inset-2 bg-primary-600 rounded-full opacity-30 animate-ping"></span>
                <MapPin className="w-8 h-8 relative z-10" />
              </div>
              <div className="mt-4 bg-white px-4 py-2 rounded-xl shadow-lg font-bold text-gray-900 border border-gray-100 text-center">
                <p className="text-xs text-gray-500 font-normal">Current Location</p>
                {driverLocation.lat.toFixed(4)}, {driverLocation.lng.toFixed(4)}
              </div>
            </motion.div>
          )}
        </div>

        {/* Tracking Details */}
        <div className="p-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8 border-b border-gray-100 pb-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gray-200 rounded-full overflow-hidden">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${driverName}`} alt="Driver" className="w-full h-full object-cover" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Your Delivery Partner</p>
                <h3 className="text-xl font-bold flex items-center gap-1">
                  {driverName}
                  {order.deliveryBoy && <ShieldCheck className="w-5 h-5 text-green-500" />}
                </h3>
                {order.deliveryBoy?.phone && (
                  <p className="text-sm text-gray-500">{order.deliveryBoy.phone}</p>
                )}
              </div>
            </div>

            <div className="bg-yellow-50 px-6 py-3 rounded-2xl border border-yellow-100 text-center">
              <p className="text-sm text-yellow-700 font-bold mb-1 flex items-center gap-1 justify-center"><Clock className="w-4 h-4" /> ETA</p>
              <p className="text-3xl font-extrabold text-yellow-800">{order.status === 'Delivered' ? 'Arrived' : `${etaMins} min`}</p>
            </div>
          </div>

          {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 text-center">
              <h3 className="font-bold text-gray-700 mb-2">Delivery Verification</h3>
              <p className="text-gray-500 text-sm mb-4">Please provide this OTP to your delivery partner to complete the order.</p>
              <div className="text-4xl font-mono font-bold tracking-[0.25em] text-gray-900 bg-white inline-block px-8 py-3 rounded-xl border-2 border-dashed border-gray-300">
                {order.otp}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackOrder;
