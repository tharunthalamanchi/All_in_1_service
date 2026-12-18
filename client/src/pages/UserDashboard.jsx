import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import {
  Clock, MapPin, Navigation, ShoppingBag, ShieldAlert, Edit, Save,
  User, Phone, Briefcase, IndianRupee, History, Map, Image, Loader, Sparkles
} from 'lucide-react';
import { setCredentials } from '../redux/authSlice';

const PRESET_AVATARS = ['Raj', 'Anita', 'Vijay', 'Sam', 'Sparky', 'Max', 'Luna', 'Rocky', 'Zoe'];

const UserDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [activeTab, setActiveTab] = useState('services');
  const [bookingsSubTab, setBookingsSubTab] = useState('active'); // 'active' or 'history'
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(user));
  const [error, setError] = useState('');

  // Settings State
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editAddress, setEditAddress] = useState(user?.addresses?.[0]?.street || '');
  const [editProfession, setEditProfession] = useState('Plumber');
  const [editHourlyRate, setEditHourlyRate] = useState('');
  const [editAvatar, setEditAvatar] = useState(user?.avatar || '');
  const [isLocating, setIsLocating] = useState(false);
  const [updateHistoryList, setUpdateHistoryList] = useState(user?.updateHistory || []);
  const [workerData, setWorkerData] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    let cancelled = false;
    const loadDashboard = async () => {
      try {
        const [bookingsResponse, ordersResponse] = await Promise.all([
          axios.get('/api/bookings/service/my'),
          axios.get('/api/orders/food/my')
        ]);
        if (cancelled) return;
        setBookings(Array.isArray(bookingsResponse.data) ? bookingsResponse.data : []);
        setOrders(Array.isArray(ordersResponse.data) ? ordersResponse.data : []);
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching dashboard data:', err);
          setError('Could not retrieve active orders/bookings. Please check your connection.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadDashboard();
    return () => { cancelled = true; };
  }, [user, navigate]);

  // Load Worker Settings Data when viewing settings
  useEffect(() => {
    if (activeTab !== 'settings' || !user || user.role !== 'worker') return;
    let cancelled = false;
    const fetchWorkerProfile = async () => {
      try {
        const res = await axios.get('/api/auth/profile');
        if (!cancelled && res.data.worker) {
          setWorkerData(res.data.worker);
          setEditProfession(res.data.worker.profession || 'Plumber');
          setEditHourlyRate(res.data.worker.hourlyRate || '');
          setUpdateHistoryList(res.data.worker.updateHistory || []);
        }
      } catch (err) {
        console.error('Error loading worker profile:', err);
      }
    };
    fetchWorkerProfile();
    return () => { cancelled = true; };
  }, [activeTab, user]);

  const handleOpenEdit = () => {
    if (!user) return;
    setEditName(user.name || '');
    setEditPhone(user.phone || '');
    setEditAddress(user.addresses?.[0]?.street || '');
    setEditAvatar(user.avatar || '');
    if (workerData) {
      setEditProfession(workerData.profession || 'Plumber');
      setEditHourlyRate(workerData.hourlyRate || '');
    }
    setEditMode(true);
  };

  if (!user) {
    return null;
  }

  const getProfileAvatar = () => {
    if (user.avatar && (user.avatar.startsWith('data:image') || user.avatar.startsWith('http'))) {
      return user.avatar;
    }
    const seed = user.avatar || user.name;
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  };

  const getWorkerAvatar = (worker) => {
    if (worker?.user?.avatar && (worker.user.avatar.startsWith('data:image') || worker.user.avatar.startsWith('http'))) {
      return worker.user.avatar;
    }
    const seed = worker?.user?.avatar || worker?.user?.name || 'Worker';
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditAvatar(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await response.json();
          if (data && data.display_name) {
            setEditAddress(data.display_name);
          } else {
            setEditAddress(`Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
          }
        } catch (err) {
          console.error(err);
          setEditAddress(`Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        console.error(err);
        alert(`Location access denied or failed: ${err.message}`);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.put('/api/auth/update-profile', {
        name: editName,
        phone: editPhone,
        address: user.role === 'user' ? editAddress : undefined,
        profession: user.role === 'worker' ? editProfession : undefined,
        hourlyRate: user.role === 'worker' ? Number(editHourlyRate) : undefined,
        avatar: editAvatar
      });

      dispatch(setCredentials({ user: res.data.user, token: localStorage.getItem('token') }));
      setUpdateHistoryList(res.data.user.role === 'worker' ? (res.data.worker?.updateHistory || []) : (res.data.user.updateHistory || []));
      setEditMode(false);
      alert('Profile details & avatar updated successfully!');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  // Filter Bookings: Active bookings (including Completed < 24h) vs Archived Bookings
  const getFilteredBookings = () => {
    const now = new Date();
    if (bookingsSubTab === 'active') {
      return bookings.filter(b => {
        if (['Pending', 'Accepted', 'OnTheWay', 'InProgress'].includes(b.status)) {
          return true;
        }
        if (['Completed', 'Cancelled'].includes(b.status)) {
          const completedTime = new Date(b.updatedAt || b.createdAt);
          const diffInMs = now - completedTime;
          const diffInHours = diffInMs / (1000 * 60 * 60);
          return diffInHours < 24; // Show in active bookings if under 24 hours old
        }
        return false;
      });
    }
    // Booking History (Completed or Cancelled older than 24 hours)
    return bookings.filter(b => {
      if (['Completed', 'Cancelled'].includes(b.status)) {
        const completedTime = new Date(b.updatedAt || b.createdAt);
        const diffInMs = now - completedTime;
        const diffInHours = diffInMs / (1000 * 60 * 60);
        return diffInHours >= 24; // Show in history if over 24 hours old
      }
      return false;
    });
  };

  const filteredBookings = getFilteredBookings();

  return (
    <div className="pt-28 pb-20 px-6 max-w-6xl mx-auto min-h-screen relative overflow-hidden">

      {/* Decorative ambient glowing circles */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full bg-primary-500/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-indigo-500/5 blur-[100px] pointer-events-none"></div>

      <div className="flex flex-col md:flex-row gap-8 relative z-10">

        {/* Sidebar */}
        <div className="w-full md:w-64 shrink-0">
          <div className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-6 border border-gray-150 shadow-xl sticky top-28 overflow-hidden">
            <div className="absolute -top-10 -right-10 w-24 h-24 rounded-full bg-primary-500/5 blur-xl pointer-events-none"></div>

            <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-100 relative">
              <div className="w-14 h-14 bg-gray-50 border border-gray-150 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center shadow-md">
                <img src={getProfileAvatar()} alt="Profile Avatar" className="w-full h-full object-cover" />
              </div>
              <div className="overflow-hidden">
                <h3 className="font-bold text-gray-900 leading-tight truncate">{user.name}</h3>
                <p className="text-xs text-gray-400 font-medium truncate max-w-[140px] mt-0.5">{user.email}</p>
                <span className="inline-block mt-2 text-[9px] uppercase font-extrabold tracking-widest text-primary-600 bg-primary-50 px-2.5 py-0.5 rounded-full border border-primary-100">
                  {user.role}
                </span>
              </div>
            </div>

            <nav className="space-y-1.5 relative font-sans">
              <button
                onClick={() => { setActiveTab('services'); setBookingsSubTab('active'); }}
                className={`w-full text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all cursor-pointer ${activeTab === 'services' && bookingsSubTab === 'active'
                    ? 'bg-gray-900 text-white shadow-md scale-[1.02]'
                    : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                Active Bookings
              </button>
              <button
                onClick={() => { setActiveTab('services'); setBookingsSubTab('history'); }}
                className={`w-full text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all cursor-pointer ${activeTab === 'services' && bookingsSubTab === 'history'
                    ? 'bg-gray-900 text-white shadow-md scale-[1.02]'
                    : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                Booking History
              </button>
              <button
                onClick={() => setActiveTab('food')}
                className={`w-full text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all cursor-pointer ${activeTab === 'food'
                    ? 'bg-gray-900 text-white shadow-md scale-[1.02]'
                    : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                My Food Orders
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full text-left px-4 py-3 rounded-2xl font-semibold text-sm transition-all cursor-pointer ${activeTab === 'settings'
                    ? 'bg-gray-900 text-white shadow-md scale-[1.02]'
                    : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                Settings &amp; Avatar
              </button>
            </nav>
          </div>
        </div>

        {/* Main Content Pane */}
        <div className="flex-grow z-10">
          <h1 className="text-3xl font-display font-extrabold mb-6 text-gray-900 flex justify-between items-center">
            <span>
              {activeTab === 'services' && (bookingsSubTab === 'active' ? 'Active Service Requests' : 'Archived Booking History')}
              {activeTab === 'food' && 'My Food Orders'}
              {activeTab === 'settings' && 'Account Settings'}
            </span>

            {activeTab === 'settings' && !editMode && (
              <button
                onClick={handleOpenEdit}
                className="flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-900 text-white font-bold rounded-xl text-xs transition-all active:scale-95 cursor-pointer shadow-md shadow-gray-900/10"
              >
                <Edit className="w-3.5 h-3.5" /> Edit Profile
              </button>
            )}
          </h1>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2 shadow-sm">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && activeTab !== 'settings' ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Loader className="w-10 h-10 text-primary-500 animate-spin mb-4" />
              <p className="font-semibold text-gray-500 font-sans">Loading details from database...</p>
            </div>
          ) : (
            <>
              {activeTab === 'services' && (
                <div className="space-y-4">

                  {/* Category Banner info */}
                  <div className="p-4 bg-gray-50 border border-gray-150 rounded-2xl text-xs font-semibold text-gray-500 flex items-center gap-2">
                    <History className="w-4 h-4 text-gray-400 shrink-0" />
                    {bookingsSubTab === 'active'
                      ? 'Displaying active bookings and recently completed service runs under the 24-hour buffer.'
                      : 'Displaying finished or cancelled historic bookings older than 24 hours.'}
                  </div>

                  {filteredBookings.length === 0 ? (
                    <div className="text-center py-16 bg-white border border-gray-150 rounded-[2.5rem] shadow-md p-8">
                      <Clock className="w-12 h-12 text-gray-300 mx-auto mb-4 animate-pulse" />
                      <p className="text-gray-500 font-bold mb-4">No bookings found under this category.</p>
                      {bookingsSubTab === 'active' && (
                        <Link to="/services" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-bold shadow-md shadow-primary-600/10 active:scale-95">
                          Book a Home Service
                        </Link>
                      )}
                    </div>
                  ) : (
                    filteredBookings.map((booking, idx) => {
                      const workerObj = booking.worker || {};
                      const workerName = workerObj.user?.name || 'Worker';
                      const hourlyRate = workerObj.hourlyRate ? `₹${workerObj.hourlyRate}/hr` : 'Pending';
                      const formattedDate = new Date(booking.scheduledAt).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      });

                      const isCompletedOrCancelled = ['Completed', 'Cancelled'].includes(booking.status);

                      return (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -4 }}
                          transition={{ delay: idx * 0.05 }}
                          key={booking._id}
                          className="bg-white rounded-[2.5rem] p-6 border border-gray-150 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden"
                        >
                          {/* Accent Gradient Border */}
                          <div className={`absolute top-0 left-0 w-2 h-full ${booking.status === 'Completed' ? 'bg-gradient-to-b from-green-500 to-emerald-600' :
                              booking.status === 'Cancelled' ? 'bg-gradient-to-b from-red-500 to-rose-600' :
                                'bg-gradient-to-b from-primary-500 to-indigo-600'
                            }`}></div>

                          <div className="flex gap-4 items-start flex-grow">
                            <div className="w-14 h-14 bg-gray-50 border border-gray-150 rounded-2xl overflow-hidden shrink-0 shadow-sm flex items-center justify-center">
                              <img src={getWorkerAvatar(workerObj)} alt={workerName} className="w-full h-full object-cover" />
                            </div>

                            <div className="font-sans">
                              <div className="flex items-center gap-3 mb-2 flex-wrap">
                                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">Booking: #{booking._id.substring(18)}</span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${booking.status === 'Completed' ? 'bg-green-50 text-green-700 border border-green-200' :
                                    booking.status === 'Cancelled' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                                  }`}>
                                  {booking.status}
                                </span>
                                {isCompletedOrCancelled && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-250 flex items-center gap-1 animate-pulse">
                                    <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                                    Recent (Auto-archives in {Math.max(1, Math.round(24 - (new Date() - new Date(booking.updatedAt || booking.createdAt)) / (1000 * 60 * 60)))}h)
                                  </span>
                                )}
                              </div>
                              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                                {workerName}
                                <span className="text-gray-500 font-semibold text-sm">({booking.serviceType})</span>
                              </h3>
                              <p className="text-xs text-gray-600 font-medium flex items-center gap-1.5 mt-1">
                                <Clock className="w-3.5 h-3.5 text-gray-400" /> Scheduled: {formattedDate}
                              </p>

                              {/* Display worker details once accepted */}
                              {['Accepted', 'OnTheWay', 'InProgress', 'Completed'].includes(booking.status) && (
                                <div className="mt-3 space-y-1 bg-gray-50/50 px-3.5 py-2.5 rounded-2xl border border-gray-150 text-xs font-semibold text-gray-600 max-w-sm">
                                  <p className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" /> <span className="text-gray-400 font-bold uppercase">Phone:</span> {workerObj.user?.phone || 'N/A'}</p>
                                  <p className="flex items-center gap-1.5"><IndianRupee className="w-3.5 h-3.5 text-gray-400 shrink-0" /> <span className="text-gray-400 font-bold uppercase">Rate:</span> ₹{workerObj.hourlyRate}/hr</p>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end w-full sm:w-auto shrink-0 font-sans">
                            <div className="text-lg font-extrabold text-gray-900 mb-2">
                              {booking.totalAmount ? `₹${booking.totalAmount}` : hourlyRate}
                            </div>
                            {booking.status !== 'Completed' && booking.status !== 'Cancelled' && (
                              <div className="bg-gray-50 px-3.5 py-1.5 rounded-xl border border-gray-200 text-xs w-full text-center sm:w-auto font-bold text-gray-600">
                                OTP: <span className="font-mono font-extrabold tracking-widest text-primary-600">{booking.otp}</span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              )}

              {activeTab === 'food' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="text-center py-16 bg-white border border-gray-150 rounded-[2.5rem] shadow-md p-8">
                      <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4 animate-pulse" />
                      <p className="text-gray-500 font-bold mb-4">No food orders placed yet.</p>
                      <Link to="/food" className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-bold shadow-md shadow-primary-600/10 active:scale-95">
                        Order Food Online
                      </Link>
                    </div>
                  ) : (
                    orders.map((order, idx) => {
                      const restaurantName = order.restaurant?.name || 'Restaurant';
                      const itemsText = order.items?.length
                        ? order.items.map(i => `${i.qty}x ${i.foodItem?.name || 'Dish'}`).join(', ')
                        : 'Food Order';
                      const formattedDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric'
                      });

                      return (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -4 }}
                          transition={{ delay: idx * 0.05 }}
                          key={order._id}
                          className="bg-white rounded-[2.5rem] p-6 border border-gray-150 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden"
                        >
                          {/* Accent Gradient Border */}
                          <div className={`absolute top-0 left-0 w-2 h-full ${order.status === 'Delivered' ? 'bg-gradient-to-b from-green-500 to-emerald-600' :
                              order.status === 'Cancelled' ? 'bg-gradient-to-b from-red-500 to-rose-600' :
                                'bg-gradient-to-b from-amber-400 to-orange-500'
                            }`}></div>

                          <div className="font-sans">
                            <div className="flex items-center gap-3 mb-2 flex-wrap">
                              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">Order: #{order._id.substring(18)}</span>
                              <span className={`px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest ${order.status === 'Delivered' ? 'bg-green-50 text-green-700' :
                                  order.status === 'Cancelled' ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-700'
                                }`}>
                                {order.status}
                              </span>
                            </div>
                            <h3 className="text-lg font-bold text-gray-800">{restaurantName}</h3>
                            <p className="text-xs text-gray-600 font-semibold mt-1 truncate max-w-md">{itemsText}</p>
                            <p className="text-xs text-gray-400 font-medium flex items-center gap-1.5 mt-1.5">
                              <Clock className="w-3.5 h-3.5 text-gray-300" /> Ordered on: {formattedDate}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-3 w-full sm:w-auto mt-4 sm:mt-0 font-sans">
                            <div className="text-lg font-extrabold text-gray-900">₹{order.totalAmount}</div>
                            {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                              <div className="flex flex-col gap-1.5 items-end">
                                <div className="bg-gray-50 px-3.5 py-1.5 rounded-xl border border-gray-200 text-xs w-full text-center sm:w-auto font-bold text-gray-600">
                                  Delivery OTP: <span className="font-mono font-extrabold tracking-widest text-primary-600">{order.otp}</span>
                                </div>
                                <Link to={`/food/track/${order._id}`} className="flex items-center gap-1.5 bg-primary-50 text-primary-600 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-primary-200 hover:bg-primary-100 transition-colors w-full sm:w-auto justify-center active:scale-95 shadow-sm">
                                  <Navigation className="w-3.5 h-3.5" /> Track Live
                                </Link>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 3: Settings with Edit Mode, Avatars, and Update Logs */}
              {activeTab === 'settings' && (
                <div className="space-y-6">
                  {editMode ? (
                    <form onSubmit={handleSaveProfile} className="bg-white border border-gray-150 rounded-[2.5rem] p-6 sm:p-8 shadow-md space-y-6 relative overflow-hidden">
                      <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none"></div>

                      <h3 className="font-bold text-gray-900 text-lg border-b border-gray-150 pb-3 flex items-center gap-2 font-display">
                        <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" /> Edit Profile Information
                      </h3>

                      {/* Avatar Customizer */}
                      <div className="p-5 bg-gray-50/50 border border-gray-150 rounded-2xl space-y-4 font-sans">
                        <span className="text-xs uppercase font-extrabold tracking-wider text-gray-400 block mb-2">Configure Profile Photo (Optional)</span>
                        <div className="flex flex-col sm:flex-row gap-6 items-center">
                          {/* Active Preview */}
                          <div className="w-20 h-20 rounded-2xl border border-gray-200 bg-white overflow-hidden shrink-0 flex items-center justify-center relative group shadow-md">
                            <img
                              src={editAvatar && (editAvatar.startsWith('data:image') || editAvatar.startsWith('http')) ? editAvatar : `https://api.dicebear.com/7.x/avataaars/svg?seed=${editAvatar || 'default'}`}
                              alt="Avatar Preview"
                              className="w-full h-full object-cover"
                            />
                            {editAvatar && (
                              <button
                                type="button"
                                onClick={() => setEditAvatar('')}
                                className="absolute inset-0 bg-red-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity text-[10px] font-bold cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          <div className="space-y-3 w-full">
                            {/* File Upload Selector */}
                            <div className="relative border border-dashed border-gray-300 hover:border-indigo-500 bg-white rounded-xl p-3.5 text-center flex flex-col items-center justify-center cursor-pointer transition-all">
                              <Image className="w-5 h-5 text-gray-400 mb-1" />
                              <span className="text-xs font-bold text-gray-600">Upload Photo File</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                              />
                            </div>

                            {/* Preset generator preset selection tags */}
                            <div>
                              <span className="text-[10px] font-extrabold text-gray-400 block mb-1.5">Or Choose An Avatar Generator Preset:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {PRESET_AVATARS.map(seed => (
                                  <button
                                    type="button"
                                    key={seed}
                                    onClick={() => setEditAvatar(seed)}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${editAvatar === seed
                                        ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                                        : 'bg-white text-gray-600 hover:bg-gray-50 border-gray-200'
                                      }`}
                                  >
                                    {seed}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans">
                        {/* Name */}
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                            <User className="w-4 h-4 text-gray-400" /> Full Name
                          </label>
                          <input
                            type="text"
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-semibold transition-all"
                          />
                        </div>

                        {/* Phone */}
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                            <Phone className="w-4 h-4 text-gray-400" /> Phone Number
                          </label>
                          <input
                            type="tel"
                            required
                            maxLength={10}
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-semibold transition-all"
                          />
                        </div>
                      </div>

                      {/* Customer Address Input */}
                      {user.role === 'user' && (
                        <div className="font-sans">
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-bold text-gray-700 flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-gray-400" /> Street Address
                            </label>
                            <button
                              type="button"
                              disabled={isLocating}
                              onClick={handleGetLocation}
                              className="text-xs bg-primary-50 hover:bg-primary-100 text-primary-600 font-bold px-3 py-1.5 rounded-full transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Navigation className="w-3.5 h-3.5" /> {isLocating ? 'Locating...' : 'Use Current Location'}
                            </button>
                          </div>
                          <textarea
                            required
                            rows={3}
                            value={editAddress}
                            onChange={(e) => setEditAddress(e.target.value)}
                            className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-semibold transition-all resize-none"
                            placeholder="Type complete home address..."
                          />
                        </div>
                      )}

                      {/* Worker Profession & Hourly Rate */}
                      {user.role === 'worker' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-gray-150 font-sans">
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                              <Briefcase className="w-4 h-4 text-gray-400" /> Profession
                            </label>
                            <select
                              value={editProfession}
                              onChange={(e) => setEditProfession(e.target.value)}
                              className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-semibold transition-all appearance-none cursor-pointer"
                            >
                              {['Plumber', 'Electrician', 'Welder', 'Carpenter', 'Painter', 'Cleaner', 'AC Technician', 'Mason', 'Gardener'].map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-1.5">
                              <IndianRupee className="w-4 h-4 text-gray-400" /> Hourly Rate (₹)
                            </label>
                            <input
                              type="number"
                              min="100"
                              required
                              value={editHourlyRate}
                              onChange={(e) => setEditHourlyRate(e.target.value)}
                              className="w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-semibold transition-all"
                            />
                          </div>
                        </div>
                      )}

                      {/* Form action buttons */}
                      <div className="flex gap-3 justify-end pt-4 font-sans">
                        <button
                          type="button"
                          onClick={() => setEditMode(false)}
                          className="px-5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-sm transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-2xl text-sm flex items-center gap-1.5 transition-colors shadow-md shadow-primary-600/10 cursor-pointer"
                        >
                          <Save className="w-4 h-4" /> Save Alterations
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="bg-white border border-gray-150 rounded-[2.5rem] p-6 sm:p-8 shadow-md space-y-6 relative overflow-hidden">
                      <div className="absolute -bottom-20 -right-20 w-48 h-48 rounded-full bg-primary-500/5 blur-3xl pointer-events-none"></div>

                      {/* Personal credentials view */}
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider mb-3">Personal Credentials</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                          <div>
                            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Account Full Name</span>
                            <p className="font-bold text-gray-850 text-base mt-0.5">{user.name}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Mobile Phone</span>
                            <p className="font-bold text-gray-850 text-base mt-0.5">{user.phone || 'Not Provided'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Customer Address Display */}
                      {user.role === 'user' && user.addresses && user.addresses.length > 0 && (
                        <div className="border-t border-gray-100 pt-5">
                          <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider mb-3">Saved Primary Address</h3>
                          <div className="flex gap-4 items-start bg-gray-50 border border-gray-100 p-5 rounded-2xl shadow-sm">
                            <div className="w-10 h-10 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center shrink-0 border border-primary-100 shadow-sm">
                              <Map className="w-5 h-5" />
                            </div>
                            <div className="font-sans">
                              <p className="text-xs font-extrabold text-primary-600 uppercase tracking-widest">{user.addresses[0].label || 'Default Home'}</p>
                              <p className="text-sm font-bold text-gray-700 mt-1">{user.addresses[0].street}</p>
                              <p className="text-[10px] text-gray-400 mt-1.5 font-bold">
                                Coordinates: {Number(user.addresses[0].lat ?? 0).toFixed(5)}, {Number(user.addresses[0].lng ?? 0).toFixed(5)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Worker parameters details */}
                      {user.role === 'worker' && workerData && (
                        <div className="border-t border-gray-100 pt-5">
                          <h3 className="font-bold text-gray-900 text-sm uppercase tracking-wider mb-3">Worker Professional Details</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                            <div>
                              <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Profession</span>
                              <p className="font-bold text-gray-850 text-base mt-0.5">{workerData.profession || 'N/A'}</p>
                            </div>
                            <div>
                              <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">Hourly Rate</span>
                              <p className="font-bold text-gray-850 text-base mt-0.5">₹{workerData.hourlyRate || 'N/A'}/hr</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Settings update logs history */}
                      <div className="border-t border-gray-100 pt-5">
                        <h3 className="font-bold text-gray-950 text-sm uppercase tracking-wider mb-3 flex items-center gap-1.5 font-display">
                          <History className="w-4 h-4 text-gray-400" /> Update Logs History
                        </h3>
                        {updateHistoryList && updateHistoryList.length > 0 ? (
                          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-2 scrollbar-thin">
                            {updateHistoryList.map((log, idx) => (
                              <div key={idx} className="flex flex-col sm:flex-row justify-between sm:items-center p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs font-semibold text-gray-705 gap-2 font-sans">
                                <div>
                                  <span className="font-bold text-primary-600 uppercase mr-2 bg-primary-50 px-2.5 py-0.5 rounded-full border border-primary-100 tracking-wide">{log.field}</span>
                                  Changed from <span className="font-extrabold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-150 inline-block shadow-sm">"{log.oldValue}"</span> to <span className="font-extrabold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-150 inline-block shadow-sm">"{log.newValue}"</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-bold shrink-0">{new Date(log.updatedAt).toLocaleString('en-IN')}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 font-bold italic font-sans">No updates have been made to your profile. Initial configurations active.</p>
                        )}
                      </div>

                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
