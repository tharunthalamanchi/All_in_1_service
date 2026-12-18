import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import {
  Users, Briefcase, ShoppingBag, ShieldCheck, AlertCircle,
  X, Eye, CreditCard, Sparkles, UserPlus, Play, Edit2
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const isAuthorized = Boolean(token && user && user.role === 'admin');

  const [loading, setLoading] = useState(() => isAuthorized);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Stats and dynamic aggregations
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalWorkers: 0,
    activeBookings: 0,
    liveOrders: 0,
    revenue: 0
  });
  const [registrationRates, setRegistrationRates] = useState({
    user: { min: 0, hour: 0, day: 0 },
    worker: { min: 0, hour: 0, day: 0 }
  });
  const [liveTransactions, setLiveTransactions] = useState([]);
  const [workerUtilization, setWorkerUtilization] = useState([]);
  const [growthTimeline, setGrowthTimeline] = useState([]);

  // Seeding/simulation states
  const [simulating, setSimulating] = useState(null); // 'user', 'booking', 'order' or null
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // KYC Visual states
  const [selectedPhoto, setSelectedPhoto] = useState(null); // { title: string, url: string }
  const [scanningWorkerId, setScanningWorkerId] = useState(null); // ID of worker currently auto-verifying

  // Editing Worker modal/state
  const [editingWorker, setEditingWorker] = useState(null); // worker details
  const [editForm, setEditForm] = useState({ hourlyRate: '', profession: '', isOnline: false });

  const applyStatsPayload = (data) => {
    setStats({
      totalUsers: data.totalUsers || 0,
      totalWorkers: data.totalWorkers || 0,
      activeBookings: data.activeBookings || 0,
      liveOrders: data.liveOrders || 0,
      revenue: data.revenue || 0
    });
    setRegistrationRates(data.registrationRates || {
      user: { min: 0, hour: 0, day: 0 },
      worker: { min: 0, hour: 0, day: 0 }
    });
    setLiveTransactions(data.liveTransactions || []);
    setWorkerUtilization(data.workerUtilization || []);
    setGrowthTimeline(data.growthTimeline || []);
  };

  const fetchData = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      setError('');
      const statsRes = await axios.get('/api/admin/stats');
      applyStatsPayload(statsRes.data);
    } catch (err) {
      console.error('Error fetching admin live stats:', err);
      setError(err.response?.data?.message || 'Failed to load live admin stats.');
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;
    const loadInitial = async () => {
      try {
        const statsRes = await axios.get('/api/admin/stats');
        if (!cancelled) {
          applyStatsPayload(statsRes.data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching admin live stats:', err);
          setError(err.response?.data?.message || 'Failed to load live admin stats.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadInitial();
    return () => { cancelled = true; };
  }, [isAuthorized]);

  // Seeding Activity Trigger
  const handleSimulateLiveActivity = async (type) => {
    setSimulating(type);
    setError('');
    try {
      const res = await axios.post('/api/admin/simulate', { type });
      setSuccessMessage(res.data.message);
      setTimeout(() => setSuccessMessage(''), 4500);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Simulation request failed.');
    } finally {
      setSimulating(null);
    }
  };

  // Manual KYC verification toggle
  const handleToggleVerify = async (workerId) => {
    setError('');
    try {
      const res = await axios.put(`/api/admin/workers/${workerId}/verify`);
      setSuccessMessage(res.data.message);
      setTimeout(() => setSuccessMessage(''), 4000);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update worker verification.');
    }
  };

  // Auto KYC OCR simulated visual trigger
  const handleAutoVerifyOCR = async (workerId) => {
    setScanningWorkerId(workerId);
    setError('');
    setTimeout(async () => {
      try {
        const res = await axios.put(`/api/admin/workers/${workerId}/auto-verify`);
        setSuccessMessage(res.data.message);
        setTimeout(() => setSuccessMessage(''), 4000);
        await fetchData();
      } catch (err) {
        setError(err.response?.data?.message || 'Auto-verification failed.');
      } finally {
        setScanningWorkerId(null);
      }
    }, 1500);
  };

  // Opening the Status modification modal
  const openEditModal = (worker) => {
    setEditingWorker(worker);
    setEditForm({
      hourlyRate: worker.hourlyRate || '',
      profession: worker.profession || '',
      isOnline: worker.isOnline || false
    });
  };

  // Submit Modified worker status fields
  const handleSaveStatus = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axios.put(`/api/admin/workers/${editingWorker._id}/status`, editForm);
      setSuccessMessage('Worker profile status adjusted successfully.');
      setTimeout(() => setSuccessMessage(''), 4000);
      setEditingWorker(null);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update worker status.');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="pt-28 pb-20 px-6 max-w-xl mx-auto text-center">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-lg">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Admin Access Required</h2>
          <p className="text-gray-600 mb-6">Please sign in with an administrator account to access platform controls.</p>
          <Link to="/login" className="inline-block bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-gray-800 transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9fafb] text-slate-800 pt-24 pb-16 px-4 md:px-8 font-sans">
      {error && (
        <div className="max-w-[1400px] mx-auto mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {loading && (
        <div className="max-w-[1400px] mx-auto mb-6 p-4 bg-white border border-gray-200 text-slate-500 text-sm font-semibold rounded-2xl">
          Loading platform telemetry...
        </div>
      )}

      {/* Toast Alert Banner */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-24 right-4 md:right-8 z-50 p-4 bg-[#4f46e5] text-white shadow-2xl rounded-2xl flex items-center gap-3 font-semibold text-sm max-w-md border border-[#4f46e5]/30"
          >
            <Sparkles className="w-5 h-5 text-amber-300 animate-spin shrink-0" />
            <span>{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-[1400px] mx-auto space-y-8">

        {/* Sleek Custom Header */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="text-left">
            <h1 className="font-extrabold text-2xl tracking-tight text-slate-900">Platform Control Administration</h1>
            <p className="text-sm text-slate-500 mt-1">Audit platform speeds, verify worker capacities, and oversee transaction streams.</p>
          </div>

          {/* Quick Stats Badges Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full md:w-auto text-left">
            <div className="bg-slate-50 border border-gray-150 p-3.5 rounded-xl">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase">Total Revenue</span>
              <p className="font-black text-lg text-slate-900 mt-0.5">₹{stats.revenue.toLocaleString()}</p>
            </div>
            <div className="bg-slate-50 border border-gray-150 p-3.5 rounded-xl">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase">Active Works</span>
              <p className="font-black text-lg text-[#cf855f] mt-0.5">{stats.activeBookings} Jobs</p>
            </div>
            <div className="bg-slate-50 border border-gray-150 p-3.5 rounded-xl">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase">Food Orders</span>
              <p className="font-black text-lg text-slate-900 mt-0.5">{stats.liveOrders} Active</p>
            </div>
            <div className="bg-slate-50 border border-gray-150 p-3.5 rounded-xl">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase">Total Users</span>
              <p className="font-black text-lg text-[#4f46e5] mt-0.5">{stats.totalUsers}</p>
            </div>
          </div>
        </div>

        {/* Live Telemetry Injection Panel */}
        <div className="bg-gradient-to-r from-[#4f46e5]/5 via-white to-[#cf855f]/5 border border-[#4f46e5]/10 rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-6 text-left">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-black text-sm text-[#4f46e5] uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
              Live Database Traffic Simulator
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed font-bold">
              Simulate actual real-time platform transactions and registrations. Click a button to seed MongoDB and instantly see transaction feeds update and worker limits reduce!
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              disabled={simulating !== null}
              onClick={() => handleSimulateLiveActivity('user')}
              className="px-5 py-3 bg-[#4f46e5] text-white hover:bg-[#4f46e5]/90 disabled:opacity-50 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> User Sign-up
            </button>
            <button
              disabled={simulating !== null}
              onClick={() => handleSimulateLiveActivity('booking')}
              className="px-5 py-3 bg-[#cf855f] text-white hover:bg-[#cf855f]/90 disabled:opacity-50 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center gap-2"
            >
              <Play className="w-4 h-4 animate-pulse" /> Paid Work Booking
            </button>
            <button
              disabled={simulating !== null}
              onClick={() => handleSimulateLiveActivity('order')}
              className="px-5 py-3 bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-50 rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" /> Dispatch Food Order
            </button>
          </div>
        </div>

        {/* Dynamic Growth Timeline & Registration rates (Minute/Hour/Day Joins) */}
        <div className="grid grid-cols-12 gap-8 items-stretch">

          {/* Day-Wise Growth Line chart */}
          <div className="col-span-12 xl:col-span-8 bg-white border border-gray-200 p-6 rounded-2xl shadow-sm text-left flex flex-col justify-between min-h-[300px]">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Day-Wise Platform Growth</h3>
                <p className="text-xs text-slate-500 mt-0.5">30-day chronological timeline of user signups, work orders, and cash flow</p>
              </div>
              <span className="text-[10px] bg-[#4f46e5]/10 text-[#4f46e5] px-2 py-1 rounded-full font-black uppercase">Live Aggregation</span>
            </div>

            <div className="h-44 w-full relative mt-4">
              {growthTimeline.length > 0 ? (
                <div className="w-full h-full relative">
                  <svg viewBox="0 0 500 120" className="w-full h-full overflow-visible">
                    {/* SVG baseline indicators */}
                    <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="60" x2="500" y2="60" stroke="#f1f5f9" strokeWidth="1" />
                    <line x1="0" y1="100" x2="500" y2="100" stroke="#f1f5f9" strokeWidth="1" />

                    {(() => {
                      const maxVal = Math.max(...growthTimeline.map(d => Math.max(d.users, d.bookings, d.orders))) || 1;
                      const pointsUsers = growthTimeline.map((d, i) => `${(i * (500 / 29))},${110 - (d.users / maxVal) * 90}`).join(' ');
                      const pointsBookings = growthTimeline.map((d, i) => `${(i * (500 / 29))},${110 - (d.bookings / maxVal) * 90}`).join(' ');
                      const pointsOrders = growthTimeline.map((d, i) => `${(i * (500 / 29))},${110 - (d.orders / maxVal) * 90}`).join(' ');

                      return (
                        <>
                          <polyline fill="none" stroke="#4f46e5" strokeWidth="2.5" points={pointsUsers} strokeLinecap="round" />
                          <polyline fill="none" stroke="#cf855f" strokeWidth="2.5" points={pointsBookings} strokeLinecap="round" />
                          <polyline fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" points={pointsOrders} strokeLinecap="round" />

                          {growthTimeline.map((d, i) => {
                            const x = i * (500 / 29);
                            return (
                              <g key={i}>
                                <line
                                  x1={x} y1="0" x2={x} y2="120"
                                  stroke="transparent" strokeWidth="10"
                                  className="cursor-pointer"
                                  onMouseEnter={() => setHoveredPoint({ ...d, idx: i, x })}
                                  onMouseLeave={() => setHoveredPoint(null)}
                                />
                                {hoveredPoint?.idx === i && (
                                  <line x1={x} y1="0" x2={x} y2="120" stroke="#4f46e5" strokeWidth="0.5" strokeDasharray="2 2" />
                                )}
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>

                  {/* Dynamic Tooltip */}
                  {hoveredPoint && (
                    <div
                      style={{ left: `${Math.min(hoveredPoint.x + 10, 360)}px` }}
                      className="absolute top-2 bg-slate-900/95 text-white p-3.5 rounded-xl text-[10px] font-black space-y-1 shadow-xl border border-slate-700 z-30 text-left"
                    >
                      <p className="text-[#cf855f] uppercase tracking-wider">{hoveredPoint.label} Stats</p>
                      <p className="flex justify-between gap-6"><span>New Users:</span> <span className="font-extrabold text-[#4f46e5]">{hoveredPoint.users}</span></p>
                      <p className="flex justify-between gap-6"><span>Service Bookings:</span> <span className="font-extrabold text-[#cf855f]">{hoveredPoint.bookings}</span></p>
                      <p className="flex justify-between gap-6"><span>Food Orders:</span> <span className="font-extrabold text-[#10b981]">{hoveredPoint.orders}</span></p>
                      <p className="flex justify-between gap-6"><span>Daily Rev:</span> <span className="font-extrabold text-amber-400">₹{hoveredPoint.revenue}</span></p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400 font-bold text-xs">Awaiting timeline statistics...</div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4 text-[9px] font-black text-slate-400 mt-2">
              <div className="flex gap-4">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#4f46e5] rounded-full"></span> Users Joined</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#cf855f] rounded-full"></span> Service Bookings</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#10b981] rounded-full"></span> Food Deliveries</span>
              </div>
              <span className="uppercase text-slate-350 italic">Hover horizontal coordinates to audit details</span>
            </div>
          </div>

          {/* Registration Speed Grid (Joined per Minute / Hour / Day) */}
          <div className="col-span-12 xl:col-span-4 bg-white border border-gray-200 p-6 rounded-2xl shadow-sm text-left flex flex-col justify-between min-h-[300px]">
            <div className="border-b border-gray-100 pb-4">
              <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Registration Speed Meters</h3>
              <p className="text-xs text-slate-500 mt-0.5">Rate at which customers and providers are joining</p>
            </div>

            <div className="space-y-4 my-auto py-2">

              {/* Users Joining Rate */}
              <div className="bg-slate-50 border border-gray-150 p-4 rounded-xl space-y-3">
                <h4 className="font-extrabold text-xs text-[#4f46e5] flex items-center gap-2">
                  <Users className="w-4 h-4" /> Customer Registration Rate
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last 5 Min</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.user.min}</p>
                  </div>
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last Hour</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.user.hour}</p>
                  </div>
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last Day</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.user.day}</p>
                  </div>
                </div>
              </div>

              {/* Workers Joining Rate */}
              <div className="bg-slate-50 border border-gray-150 p-4 rounded-xl space-y-3">
                <h4 className="font-extrabold text-xs text-[#cf855f] flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> Worker Registration Rate
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last 5 Min</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.worker.min}</p>
                  </div>
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last Hour</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.worker.hour}</p>
                  </div>
                  <div className="bg-white border border-gray-200 p-2.5 rounded-lg">
                    <span className="text-[8.5px] text-slate-400 font-extrabold uppercase">Last Day</span>
                    <p className="font-black text-base text-slate-900 mt-0.5">{registrationRates.worker.day}</p>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Live Transaction cash flow ledger (Every Second Payments Audit) */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm text-left">
          <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
            <div>
              <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Live Payments Ledger</h3>
              <p className="text-xs text-slate-500 mt-0.5">Streaming transaction ledger audited in real-time down to the second</p>
            </div>
            <span className="flex items-center gap-1 text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full animate-pulse">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live Cashflow Audits
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto pr-2 space-y-3 scrollbar-thin">
            {liveTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-400 font-bold text-xs italic">
                Awaiting cash flow transaction simulation streams...
              </div>
            ) : (
              liveTransactions.map((tx) => (
                <div
                  key={tx._id}
                  className="flex flex-col sm:flex-row justify-between sm:items-center p-4 bg-slate-50 border border-gray-150 rounded-xl hover:bg-slate-100/50 transition-colors gap-4"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 bg-emerald-100 border border-emerald-200 rounded-xl flex items-center justify-center shrink-0">
                      <CreditCard className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 uppercase tracking-wide">
                        {tx.type} • <span className="text-slate-400 text-[10px] font-bold">{tx.paymentMethod}</span>
                      </p>
                      <p className="text-[10px] font-bold text-[#4f46e5] mt-0.5">
                        Customer Phone: <span className="font-mono text-slate-700 bg-white border border-gray-200 px-1.5 py-0.2 rounded text-[9.5px] font-black">{tx.account}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right sm:items-end flex flex-row sm:flex-col justify-between sm:justify-center items-center gap-2 sm:gap-0.5 shrink-0">
                    <p className="font-black text-sm text-emerald-600 font-mono">₹{tx.amount.toFixed(2)}</p>
                    <p className="text-[9px] text-slate-400 font-bold bg-white border border-gray-200 px-2 py-0.5 rounded shadow-sm">
                      Processed at: {new Date(tx.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Worker Registries, Remaining limits (Daily and Monthly Caps) and Auto/Manual KYC overrides */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm text-left">
          <div className="border-b border-gray-100 pb-4 mb-6">
            <h3 className="font-extrabold text-lg text-slate-900 tracking-tight">Worker Utilization Caps & KYC Audit Center</h3>
            <p className="text-xs text-slate-500 mt-0.5">Oversee remaining booking limits, run auto-OCR matching verifications, or modify status manually</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

            {/* Worker capacity limit cards registry */}
            <div className="space-y-4">
              <h4 className="font-extrabold text-sm text-slate-800 border-b border-gray-100 pb-2 mb-2 flex items-center justify-between">
                <span>Remaining Limits Directory</span>
                <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded font-black">Limits: Daily 3 | Monthly 15</span>
              </h4>

              {workerUtilization.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-semibold text-xs italic">Awaiting worker registry synchronization...</div>
              ) : (
                workerUtilization.map((wk) => (
                  <div key={wk._id} className="bg-slate-50 border border-gray-150 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                    <div className="space-y-1 flex-grow">
                      <div className="flex items-center gap-2">
                        <p className="font-black text-sm text-slate-850">{wk.name}</p>
                        {wk.isOnline ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-350"></span>
                        )}
                        <span className="text-[8.5px] bg-[#4f46e5]/10 text-[#4f46e5] px-1.5 py-0.2 rounded font-black uppercase">{wk.profession}</span>
                      </div>

                      {/* Daily Cap utilization progress bar (out of 3) */}
                      <div className="space-y-1 text-[9px] font-bold">
                        <div className="flex justify-between">
                          <span className="text-slate-450 uppercase">Daily Jobs Cap (Max 3)</span>
                          <span className="text-[#cf855f] font-black">{wk.dailyLimitDone} Done • {wk.dailyLimitRemaining} Slots Left</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 rounded overflow-hidden shadow-inner">
                          <div
                            style={{ width: `${(wk.dailyLimitDone / 3) * 100}%` }}
                            className="h-full bg-[#cf855f]"
                          ></div>
                        </div>
                      </div>

                      {/* Monthly Cap utilization progress bar (out of 15) */}
                      <div className="space-y-1 text-[9px] font-bold pt-1">
                        <div className="flex justify-between">
                          <span className="text-slate-450 uppercase">Monthly Jobs Cap (Max 15)</span>
                          <span className="text-[#4f46e5] font-black">{wk.monthlyLimitDone} Done • {wk.monthlyLimitRemaining} Slots Left</span>
                        </div>
                        <div className="w-full bg-gray-200 h-2 rounded overflow-hidden shadow-inner">
                          <div
                            style={{ width: `${(wk.monthlyLimitDone / 15) * 100}%` }}
                            className="h-full bg-[#4f46e5]"
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 w-full md:w-auto shrink-0 pt-2 md:pt-0">
                      <button
                        onClick={() => openEditModal(wk)}
                        className="w-full md:w-auto px-4 py-1.5 bg-white border border-gray-250 hover:bg-slate-50 rounded-lg text-[9.5px] font-black uppercase text-slate-655 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3 text-slate-400" /> Modify Status
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* KYC overrides, Auto scanning simulation & Aadhaar Lightboxes */}
            <div className="space-y-4">
              <h4 className="font-extrabold text-sm text-slate-800 border-b border-gray-100 pb-2 mb-2">
                KYC Document Verification Center
              </h4>

              {workerUtilization.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-semibold text-xs italic">Awaiting worker records audit...</div>
              ) : (
                workerUtilization.map((wk) => (
                  <div key={wk._id} className="bg-slate-50 border border-gray-150 p-4 rounded-xl space-y-3 text-left">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div>
                        <p className="font-black text-sm text-slate-900">{wk.name}</p>
                        <p className="text-[10px] text-slate-450 font-bold mt-0.5">PAN Card: <span className="font-mono bg-white px-1.5 py-0.2 rounded border text-slate-700">{wk.panNumber || 'Pending'}</span></p>
                      </div>

                      {wk.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-emerald-50 text-emerald-700 font-black text-[9px] rounded-full uppercase tracking-wider border border-emerald-200 shadow-sm">
                          <ShieldCheck className="w-3.5 h-3.5" /> Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-amber-50 text-amber-700 font-black text-[9px] rounded-full uppercase tracking-wider border border-amber-200 shadow-sm animate-pulse">
                          <AlertCircle className="w-3.5 h-3.5" /> KYC Pending
                        </span>
                      )}
                    </div>

                    {/* Aadhaar and PAN Photo lightbox pre-triggers */}
                    <div className="flex gap-2">
                      {wk.aadhaarPhoto ? (
                        <button
                          onClick={() => setSelectedPhoto({ title: `${wk.name}'s Aadhaar Proof`, url: wk.aadhaarPhoto })}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white hover:bg-slate-50 border border-gray-250 rounded-lg text-[9px] font-black uppercase text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" /> Aadhaar Proof
                        </button>
                      ) : (
                        <span className="flex-1 text-center py-1.5 bg-slate-100 text-slate-400 rounded-lg text-[9px] font-bold border border-dashed border-gray-200">No Aadhaar File</span>
                      )}

                      {wk.panPhoto ? (
                        <button
                          onClick={() => setSelectedPhoto({ title: `${wk.name}'s PAN Proof`, url: wk.panPhoto })}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white hover:bg-slate-50 border border-gray-250 rounded-lg text-[9px] font-black uppercase text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" /> PAN Proof
                        </button>
                      ) : (
                        <span className="flex-1 text-center py-1.5 bg-slate-100 text-slate-400 rounded-lg text-[9px] font-bold border border-dashed border-gray-200">No PAN File</span>
                      )}
                    </div>

                    {/* Manual override and Simulated OCR auto verification actions both */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-gray-150">
                      <button
                        onClick={() => handleToggleVerify(wk._id)}
                        className={`flex-1 px-4 py-2 border rounded-xl text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${wk.isVerified
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200'
                          : 'bg-white hover:bg-slate-50 text-[#4f46e5] border-gray-250 shadow-sm'
                          }`}
                      >
                        {wk.isVerified ? 'Revoke Approval' : 'Manual Approve Partner'}
                      </button>

                      <button
                        disabled={scanningWorkerId !== null || wk.isVerified}
                        onClick={() => handleAutoVerifyOCR(wk._id)}
                        className={`flex-1 px-4 py-2 bg-gradient-to-r from-[#4f46e5] to-indigo-600 text-white rounded-xl text-[9px] font-black uppercase tracking-wider shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1 relative overflow-hidden`}
                      >
                        {scanningWorkerId === wk._id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
                            <span>OCR Scanner Matching...</span>
                            <span className="absolute inset-0 bg-[#4f46e5]/10 animate-pulse"></span>
                          </>
                        ) : wk.isVerified ? (
                          <span>OCR Matches Passed</span>
                        ) : (
                          <span>Auto-Verify via OCR</span>
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>

      </div>

      {/* SECURE LIGHTBOX MODAL FOR DOCUMENTS */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl relative border border-slate-200 text-left"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">{selectedPhoto.title}</h3>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center text-slate-400 hover:text-slate-700 shadow-sm transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 flex justify-center bg-slate-900">
                <img
                  src={selectedPhoto.url}
                  alt="KYC Proof"
                  className="max-h-[360px] object-contain rounded-xl shadow-lg border border-slate-800"
                />
              </div>
              <div className="p-4 border-t border-gray-200 bg-slate-50 text-center text-[9px] font-black text-slate-450 uppercase tracking-widest">
                QuickFix Secure Administration Vault
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT MODAL FOR OVERRIDING WORKER STATUS */}
      <AnimatePresence>
        {editingWorker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl relative border border-slate-200 text-left"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100">
                <div>
                  <h3 className="font-extrabold text-slate-900 tracking-tight">Adjust Status & Rate</h3>
                  <p className="text-[10px] text-slate-450 uppercase tracking-wide font-extrabold mt-0.5">Auditing profile: {editingWorker.name}</p>
                </div>
                <button
                  onClick={() => setEditingWorker(null)}
                  className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 border border-gray-200 flex items-center justify-center text-slate-400 hover:text-slate-700 shadow-sm transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveStatus} className="p-6 space-y-4">

                {/* Profession category */}
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-400">Profession Category</label>
                  <select
                    value={editForm.profession}
                    onChange={(e) => setEditForm(prev => ({ ...prev, profession: e.target.value }))}
                    className="w-full bg-slate-50 border border-gray-200 p-2.5 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-[#4f46e5]"
                  >
                    {['Plumber', 'Electrician', 'Welder', 'Carpenter', 'Painter', 'AC Technician'].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                {/* Hourly rate input */}
                <div className="space-y-1.5 text-left">
                  <label className="text-[10px] uppercase font-black tracking-wider text-slate-400">Hourly Rate (₹/hr)</label>
                  <input
                    type="number"
                    value={editForm.hourlyRate}
                    onChange={(e) => setEditForm(prev => ({ ...prev, hourlyRate: e.target.value }))}
                    className="w-full bg-slate-50 border border-gray-200 p-2.5 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-[#4f46e5] shadow-inner font-mono"
                    required
                  />
                </div>

                {/* isOnline Online presence status toggle */}
                <div className="flex items-center justify-between bg-slate-50 border border-gray-150 p-3.5 rounded-xl text-left">
                  <div>
                    <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">Online Visibility Status</span>
                    <p className="text-[9.5px] text-slate-400 font-extrabold mt-0.5">Toggle availability to take booking slots</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditForm(prev => ({ ...prev, isOnline: !prev.isOnline }))}
                    className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${editForm.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform ${editForm.isOnline ? 'translate-x-6' : 'translate-x-0'
                      }`}></div>
                  </button>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setEditingWorker(null)}
                    className="flex-1 py-2.5 bg-slate-50 hover:bg-slate-100 border border-gray-250 rounded-xl text-[10px] font-black uppercase text-slate-655 tracking-wider transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#4f46e5] hover:bg-[#4f46e5]/90 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-md cursor-pointer"
                  >
                    Save Modifications
                  </button>
                </div>

              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminDashboard;
