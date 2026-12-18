import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import {
  CheckCircle2, Clock, MapPin, Phone, User, ShieldCheck,
  XCircle, AlertTriangle, AlertCircle, Loader, DollarSign, Calendar, History, Sparkles
} from 'lucide-react';

const WorkerDashboard = () => {
  const { user, token } = useSelector((state) => state.auth);
  const isAuthorized = Boolean(token && user && ['worker', 'admin'].includes(user.role));

  const [jobs, setJobs] = useState([]);
  const [workerProfile, setWorkerProfile] = useState(null);
  const [loading, setLoading] = useState(() => isAuthorized);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [otpInputs, setOtpInputs] = useState({}); // { jobId: string }
  const [successMessage, setSuccessMessage] = useState('');

  const refreshWorkerDashboard = useCallback(async () => {
    if (!isAuthorized) return;
    try {
      const [jobsRes, profileRes] = await Promise.all([
        axios.get('/api/bookings/service/worker-jobs'),
        axios.get('/api/auth/profile')
      ]);
      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
      if (profileRes.data && profileRes.data.worker) {
        setWorkerProfile(profileRes.data.worker);
      }
    } catch (err) {
      console.error('Error loading worker jobs:', err);
      setError(err.response?.data?.message || 'Could not retrieve booking jobs. Please check connection.');
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;
    const loadInitial = async () => {
      try {
        const [jobsRes, profileRes] = await Promise.all([
          axios.get('/api/bookings/service/worker-jobs'),
          axios.get('/api/auth/profile')
        ]);
        if (cancelled) return;
        setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
        if (profileRes.data && profileRes.data.worker) {
          setWorkerProfile(profileRes.data.worker);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading worker jobs:', err);
          setError(err.response?.data?.message || 'Could not retrieve booking jobs. Please check connection.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadInitial();
    return () => { cancelled = true; };
  }, [isAuthorized]);

  const getCustomerAvatar = (jobUser) => {
    if (jobUser?.avatar && (jobUser.avatar.startsWith('data:image') || jobUser.avatar.startsWith('http'))) {
      return jobUser.avatar;
    }
    const seed = jobUser?.avatar || jobUser?.name || 'Customer';
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  };

  const handleUpdateStatus = async (jobId, newStatus, otpVal = '') => {
    setError('');
    try {
      const res = await axios.put(`/api/bookings/service/${jobId}/status`, {
        status: newStatus,
        otp: otpVal
      });

      // Update jobs list in state
      setJobs(jobs.map(job => job._id === jobId ? { ...job, status: res.data.status, totalAmount: res.data.totalAmount } : job));

      // Show success alert
      const actionText = newStatus === 'Accepted' ? 'accepted request' : newStatus === 'Cancelled' ? 'declined work' : `marked ${newStatus}`;
      setSuccessMessage(`Successfully ${actionText}!`);
      setTimeout(() => setSuccessMessage(''), 4000);

      // Clear OTP input for this job
      if (newStatus === 'Completed') {
        setOtpInputs(prev => ({ ...prev, [jobId]: '' }));
        refreshWorkerDashboard();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update job status.');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="pt-28 pb-20 px-6 max-w-xl mx-auto text-center">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-lg">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Worker Access Required</h2>
          <p className="text-gray-600 mb-6">Please sign in with a registered worker account to manage service jobs.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/login" className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-gray-800 transition-colors">
              Sign In
            </Link>
            <Link to="/worker-register" className="bg-secondary-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-secondary-700 transition-colors">
              Register as Worker
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Filter Jobs
  const getJobsByTab = () => {
    if (activeTab === 'pending') {
      return jobs.filter(j => j.status === 'Pending');
    }
    if (activeTab === 'active') {
      return jobs.filter(j => ['Accepted', 'OnTheWay', 'InProgress'].includes(j.status));
    }
    return jobs.filter(j => ['Completed', 'Cancelled'].includes(j.status));
  };

  const filteredJobs = getJobsByTab();

  const getKPIStats = () => {
    const pendingCount = jobs.filter(j => j.status === 'Pending').length;
    const activeCount = jobs.filter(j => ['Accepted', 'OnTheWay', 'InProgress'].includes(j.status)).length;
    const completedJobs = jobs.filter(j => j.status === 'Completed');
    const totalEarnings = completedJobs.reduce((acc, curr) => acc + (curr.totalAmount || curr.worker?.hourlyRate * 2 || 800), 0);

    return {
      pendingCount,
      activeCount,
      earnings: totalEarnings || workerProfile?.earnings || 0
    };
  };

  const kpis = getKPIStats();

  return (
    <div className="pt-24 pb-20 px-6 max-w-5xl mx-auto min-h-screen relative overflow-hidden">

      {/* Decorative ambient glowing circles */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full bg-primary-500/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-indigo-500/5 blur-[100px] pointer-events-none"></div>

      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8 relative z-10">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-gray-950 flex items-center gap-2">
            Worker Operations <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage service coordinates, request details, and complete active bookings</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {workerProfile?.isVerified && (
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-blue-50 text-blue-700 font-extrabold text-xs rounded-full border border-blue-200 uppercase tracking-wider animate-pulse">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> Verified Partner
            </span>
          )}
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-extrabold text-xs rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 uppercase tracking-wider cursor-pointer border border-gray-900"
          >
            <User className="w-4 h-4" /> Settings &amp; Profile Picture
          </Link>
        </div>
      </div>

      {/* Success Banner */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 shadow-lg font-semibold text-sm animate-pulse relative z-10"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2 relative z-10 shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Stats Panel with gradients */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 relative z-10">
        <motion.div
          whileHover={{ y: -6, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="bg-gradient-to-tr from-amber-500 via-amber-600 to-orange-700 text-white p-6 rounded-[2rem] border border-amber-400/20 shadow-xl flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 shadow-inner flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest font-sans">Pending Requests</p>
            <h2 className="text-3xl font-extrabold text-white mt-0.5 tracking-tight">{kpis.pendingCount}</h2>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -6, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="bg-gradient-to-tr from-indigo-500 via-indigo-600 to-blue-700 text-white p-6 rounded-[2rem] border border-indigo-400/20 shadow-xl flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 shadow-inner flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest font-sans">Active Bookings</p>
            <h2 className="text-3xl font-extrabold text-white mt-0.5 tracking-tight">{kpis.activeCount}</h2>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -6, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 300 }}
          className="bg-gradient-to-tr from-emerald-500 via-emerald-600 to-teal-700 text-white p-6 rounded-[2rem] border border-emerald-400/20 shadow-xl flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 shadow-inner flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest font-sans">Total Earnings</p>
            <h2 className="text-3xl font-extrabold text-white mt-0.5 tracking-tight">₹{kpis.earnings.toLocaleString('en-IN')}</h2>
          </div>
        </motion.div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-8 gap-6 relative z-10 font-sans">
        <button
          onClick={() => setActiveTab('pending')}
          className={`pb-4 px-2 font-bold text-sm transition-all border-b-2 relative cursor-pointer ${activeTab === 'pending' ? 'border-gray-950 text-gray-950' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
        >
          New Requests ({kpis.pendingCount})
          {kpis.pendingCount > 0 && <span className="absolute top-0 -right-2.5 w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>}
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`pb-4 px-2 font-bold text-sm transition-all border-b-2 cursor-pointer ${activeTab === 'active' ? 'border-gray-950 text-gray-950' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
        >
          Active Operations ({kpis.activeCount})
        </button>
        <button
          onClick={() => setActiveTab('archived')}
          className={`pb-4 px-2 font-bold text-sm transition-all border-b-2 cursor-pointer ${activeTab === 'archived' ? 'border-gray-950 text-gray-950' : 'border-transparent text-gray-400 hover:text-gray-600'
            }`}
        >
          Booking History
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 relative z-10">
          <Loader className="w-10 h-10 text-primary-500 animate-spin mb-4" />
          <p className="font-semibold text-gray-500 font-sans">Retrieving operational bookings...</p>
        </div>
      ) : (
        <div className="space-y-6 relative z-10">

          {activeTab === 'archived' && (
            <div className="p-4 bg-gray-50 border border-gray-150 rounded-2xl text-xs font-semibold text-gray-500 flex items-center gap-2">
              <History className="w-4 h-4 text-gray-400 shrink-0" />
              <span>Booking History Logs: Displays complete customer contact records for previously served jobs.</span>
            </div>
          )}

          {filteredJobs.length === 0 ? (
            <div className="text-center py-16 bg-white border border-gray-150 rounded-[2.5rem] shadow-md">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-bold text-lg">No jobs under this tab.</p>
              <p className="text-xs text-gray-400 mt-1 font-medium font-sans">Excellent! All bookings are fully operational.</p>
            </div>
          ) : (
            filteredJobs.map(job => {
              const customerName = job.user?.name || 'Customer';
              const phone = job.user?.phone || 'Not Provided';
              const street = job.address?.street || 'Not Provided';
              const city = job.address?.city || 'Not Provided';
              const formattedDate = new Date(job.scheduledAt).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
              });

              const isPending = job.status === 'Pending';
              const isAccepted = job.status === 'Accepted';
              const isOnTheWay = job.status === 'OnTheWay';
              const isInProgress = job.status === 'InProgress';
              const isArchived = ['Completed', 'Cancelled'].includes(job.status);

              const isCompletedOver24Hours = job.status === 'Completed' && (new Date() - new Date(job.updatedAt)) > 24 * 60 * 60 * 1000;

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -4 }}
                  key={job._id}
                  className={`bg-white rounded-[2.5rem] p-6 sm:p-8 border shadow-md relative overflow-hidden transition-all hover:shadow-xl ${isPending ? 'border-amber-100' : 'border-gray-150'
                    }`}
                >
                  {/* Glowing vertical accent lines */}
                  {isPending && <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-amber-400 to-orange-500 animate-pulse"></div>}
                  {!isPending && !isArchived && <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-indigo-500 to-blue-600"></div>}
                  {isArchived && <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-gray-300 to-gray-400"></div>}

                  {isCompletedOver24Hours && (
                    <div className="absolute top-3 right-4 text-[9px] font-extrabold uppercase bg-gray-100 text-gray-400 px-2.5 py-0.5 rounded-full border">
                      Archived &gt; 24h
                    </div>
                  )}

                  <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                    <div className="flex-grow space-y-4 w-full">

                      {/* Job Header */}
                      <div className="flex items-center gap-3.5 flex-wrap">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest font-mono">ID: #{job._id.substring(18)}</span>
                        <span className={`px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${isPending ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse' :
                            job.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                              job.status === 'Cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                                'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}>
                          {job.status}
                        </span>
                      </div>

                      {/* Customer Info Card */}
                      <div className="flex gap-4 items-start bg-gray-50/50 p-4 rounded-2xl border border-gray-100/50">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border bg-white flex items-center justify-center shadow-sm">
                          <img src={getCustomerAvatar(job.user)} alt={customerName} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <h3 className="font-extrabold text-gray-900 text-lg">{customerName}</h3>
                          <p className="text-xs text-primary-600 font-bold mt-0.5">{job.serviceType} Domestic Request</p>
                        </div>
                      </div>

                      {/* Details row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 font-sans">
                        {/* Address */}
                        <div>
                          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Service Location Address</span>
                          {isPending ? (
                            <p className="text-sm font-bold text-amber-700 flex items-center gap-1.5 mt-1 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100 w-fit">
                              <AlertTriangle className="w-3.5 h-3.5" /> 🔒 Accept request to unlock address
                            </p>
                          ) : (
                            <div>
                              <p className="text-sm font-semibold text-gray-700 mt-1 flex items-center gap-1.5">
                                <MapPin className="w-4 h-4 text-gray-400 shrink-0" /> {street}, {city}
                              </p>
                              {!isPending && isArchived && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 mt-1.5 uppercase tracking-wider">
                                  <ShieldCheck className="w-3 h-3 text-green-600 shrink-0" /> Permanent Archive
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Phone */}
                        <div>
                          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Customer Mobile Phone</span>
                          {isPending ? (
                            <p className="text-sm font-bold text-amber-700 flex items-center gap-1.5 mt-1 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100 w-fit">
                              <AlertTriangle className="w-3.5 h-3.5" /> 🔒 Accept request to unlock phone
                            </p>
                          ) : (
                            <p className="text-sm font-semibold text-gray-700 mt-1 flex items-center gap-1.5">
                              <Phone className="w-4 h-4 text-gray-400 shrink-0" /> {phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Scheduled Time & Description */}
                      <div className="pt-2 font-sans border-t border-gray-100/50">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Booking Schedule &amp; Purpose</span>
                        <p className="text-sm text-gray-700 mt-1 font-semibold flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-gray-400" /> Scheduled: <span className="text-gray-900 font-extrabold">{formattedDate}</span>
                        </p>
                        <p className="text-xs text-gray-500 mt-2 italic font-medium bg-gray-50 p-3 rounded-xl border border-gray-100">“{job.description}”</p>
                      </div>

                      {/* Job Progress Stepper Timeline */}
                      <div className="pt-4 border-t border-gray-100/50">
                        <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block mb-2">Operations Timeline Tracker</span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border ${isPending ? 'bg-amber-500 text-white border-amber-500' : 'bg-gray-50 text-gray-400 border-gray-150'}`}>1. Scheduled</span>
                          <div className="w-3 h-0.5 bg-gray-200"></div>
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border ${isAccepted ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : (isOnTheWay || isInProgress || job.status === 'Completed') ? 'bg-indigo-50 text-indigo-500 border-indigo-150' : 'bg-gray-50 text-gray-400 border-gray-150'}`}>2. Accepted</span>
                          <div className="w-3 h-0.5 bg-gray-200"></div>
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border ${isOnTheWay ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : (isInProgress || job.status === 'Completed') ? 'bg-indigo-50 text-indigo-500 border-indigo-150' : 'bg-gray-50 text-gray-400 border-gray-150'}`}>3. On Way</span>
                          <div className="w-3 h-0.5 bg-gray-200"></div>
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border ${isInProgress ? 'bg-indigo-600 text-white border-indigo-600 animate-pulse' : (job.status === 'Completed') ? 'bg-indigo-50 text-indigo-500 border-indigo-150' : 'bg-gray-50 text-gray-400 border-gray-150'}`}>4. In Progress</span>
                          <div className="w-3 h-0.5 bg-gray-200"></div>
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border ${job.status === 'Completed' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-gray-50 text-gray-400 border-gray-150'}`}>5. Completed</span>
                        </div>
                      </div>

                    </div>

                    {/* Actions block */}
                    <div className="shrink-0 w-full lg:w-fit border-t lg:border-t-0 lg:border-l border-gray-100 pt-6 lg:pt-0 lg:pl-6 flex flex-col justify-center items-end gap-3.5">
                      {isPending && (
                        <div className="flex gap-3 w-full lg:w-auto">
                          <button
                            onClick={() => handleUpdateStatus(job._id, 'Cancelled')}
                            className="flex-1 lg:flex-none px-5 py-3 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold rounded-2xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" /> Decline Request
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(job._id, 'Accepted')}
                            className="flex-1 lg:flex-none px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-2xl text-xs transition-colors shadow-md shadow-primary-600/10 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Accept Booking
                          </button>
                        </div>
                      )}

                      {(isAccepted || isOnTheWay || isInProgress) && (
                        <div className="w-full space-y-4">

                          {/* Status Stepper actions */}
                          <div className="flex flex-wrap gap-2 justify-end">
                            {isAccepted && (
                              <button
                                onClick={() => handleUpdateStatus(job._id, 'OnTheWay')}
                                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold rounded-xl text-xs transition-all cursor-pointer shadow-sm"
                              >
                                Mark: On The Way
                              </button>
                            )}

                            {isOnTheWay && (
                              <button
                                onClick={() => handleUpdateStatus(job._id, 'InProgress')}
                                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold rounded-xl text-xs transition-all cursor-pointer shadow-sm"
                              >
                                Mark: Work Started
                              </button>
                            )}
                          </div>

                          {/* OTP entry layout */}
                          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-150 flex flex-col items-center max-w-[280px] ml-auto">
                            <p className="text-xs font-extrabold text-gray-700 mb-2 font-display">Complete Booking (OTP Check)</p>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const code = otpInputs[job._id];
                                if (!code || code.length !== 4) {
                                  alert('Please enter a valid 4-digit code.');
                                  return;
                                }
                                handleUpdateStatus(job._id, 'Completed', code);
                              }}
                              className="flex gap-2 w-full"
                            >
                              <input
                                type="text"
                                placeholder="4-Digit OTP"
                                maxLength={4}
                                required
                                value={otpInputs[job._id] || ''}
                                onChange={(e) => setOtpInputs({ ...otpInputs, [job._id]: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl bg-white border border-gray-250 focus:ring-2 focus:ring-primary-500 outline-none text-center font-mono font-extrabold tracking-widest text-sm"
                              />
                              <button
                                type="submit"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl cursor-pointer transition-colors shadow-md shadow-emerald-600/10"
                              >
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                            </form>
                            <p className="text-[10px] text-gray-400 mt-1.5 text-center font-semibold font-sans">Ask customer for completion code</p>
                          </div>

                        </div>
                      )}

                      {/* Earnings detail */}
                      {job.status === 'Completed' && (
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block font-sans">Job Earnings</span>
                          <span className="text-xl font-extrabold text-emerald-700 mt-0.5 block tracking-tight">₹{job.totalAmount || job.worker?.hourlyRate * 2 || 800}</span>
                        </div>
                      )}
                    </div>
                  </div>

                </motion.div>
              );
            })
          )}
        </div>
      )}

    </div>
  );
};

export default WorkerDashboard;
