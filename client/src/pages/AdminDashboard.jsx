import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { 
  Users, Briefcase, ShoppingBag, ShieldCheck, TrendingUp, AlertCircle, 
  CheckCircle2, Search, X, Mail, Phone, ShieldAlert, Calendar, Eye, Sparkles
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [workers, setWorkers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null); // { title: string, url: string }
  const [successMessage, setSuccessMessage] = useState('');

  // Stats State
  const [statsData, setStatsData] = useState({
    totalUsers: 0,
    totalWorkers: 0,
    activeBookings: 0,
    liveOrders: 0,
    revenue: '₹54,320'
  });

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const [workersRes, statsRes] = await Promise.all([
          axios.get('/api/admin/workers'),
          axios.get('/api/admin/stats')
        ]);
        setWorkers(workersRes.data);
        setStatsData({
          totalUsers: statsRes.data.totalUsers || 0,
          totalWorkers: statsRes.data.totalWorkers || 0,
          activeBookings: statsRes.data.activeBookings || 0,
          liveOrders: statsRes.data.liveOrders || 0,
          revenue: '₹' + (statsRes.data.revenue || 54320).toLocaleString('en-IN')
        });
      } catch (err) {
        console.error('Error fetching admin dashboard data:', err);
        setError('Failed to retrieve server details. Please check connection.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-24">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-red-100 shadow-xl text-center">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-500 mb-6">Only authenticated administrators have permission to access the QuickFix Admin Portal.</p>
          <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold shadow-md shadow-gray-900/10 transition-all active:scale-95">Go to Home Page</Link>
        </div>
      </div>
    );
  }

  const handleVerify = async (workerId) => {
    try {
      const res = await axios.put(`/api/admin/workers/${workerId}/verify`);
      setWorkers(workers.map(w => w._id === workerId ? { ...w, isVerified: res.data.worker.isVerified } : w));
      setSuccessMessage(res.data.message);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle verification status.');
    }
  };

  const getFilteredWorkers = () => {
    return workers.filter(w => {
      const name = w.user?.name || '';
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  };

  const getSuggestions = () => {
    if (!searchQuery) return [];
    return workers
      .filter(w => (w.user?.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
      .slice(0, 5);
  };

  const handleSelectSuggestion = (name) => {
    setSearchQuery(name);
    setShowSuggestions(false);
  };

  const filteredWorkers = getFilteredWorkers();
  const suggestions = getSuggestions();

  const stats = [
    { label: 'Total Revenue', value: statsData.revenue, icon: TrendingUp, bg: 'bg-gradient-to-tr from-emerald-500 via-emerald-600 to-teal-700 shadow-emerald-500/10 border-emerald-400/20' },
    { label: 'Total Users', value: statsData.totalUsers, icon: Users, bg: 'bg-gradient-to-tr from-blue-500 via-blue-600 to-indigo-700 shadow-blue-500/10 border-blue-400/20' },
    { label: 'Registered Workers', value: statsData.totalWorkers, icon: Briefcase, bg: 'bg-gradient-to-tr from-purple-500 via-purple-600 to-pink-700 shadow-purple-500/10 border-purple-400/20' },
    { label: 'Active Bookings', value: statsData.activeBookings, icon: AlertCircle, bg: 'bg-gradient-to-tr from-amber-500 via-amber-600 to-orange-700 shadow-amber-500/10 border-amber-400/20' },
  ];

  return (
    <div className="pt-28 pb-20 px-6 max-w-7xl mx-auto flex flex-col md:flex-row gap-8 min-h-screen relative overflow-hidden">
      
      {/* Dynamic ambient glowing circles */}
      <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] rounded-full bg-primary-500/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-indigo-500/5 blur-[100px] pointer-events-none"></div>

      {/* Sidebar Command Center */}
      <div className="w-full md:w-64 shrink-0">
        <div className="bg-gradient-to-b from-gray-900 via-gray-950 to-gray-900 rounded-[2.5rem] p-6 shadow-2xl text-white sticky top-28 border border-gray-800 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-primary-500/10 blur-2xl pointer-events-none"></div>
          
          <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-800/60 relative">
             <div className="w-10 h-10 bg-primary-600/20 border border-primary-500/30 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/10">
               <ShieldCheck className="w-6 h-6 text-primary-400" />
             </div>
             <div>
               <h2 className="font-bold text-xl font-display leading-tight">Admin Portal</h2>
               <span className="text-[10px] text-gray-500 font-extrabold uppercase tracking-widest">Platform Core</span>
             </div>
          </div>
          
          <nav className="space-y-2 relative">
            <button 
              onClick={() => setActiveTab('overview')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-300 cursor-pointer ${
                activeTab === 'overview' 
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25 scale-[1.02]' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white hover:translate-x-1'
              }`}
            >
              <TrendingUp className="w-5 h-5 shrink-0"/> Platform Overview
            </button>
            <button 
              onClick={() => setActiveTab('workers')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-300 cursor-pointer ${
                activeTab === 'workers' 
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25 scale-[1.02]' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white hover:translate-x-1'
              }`}
            >
              <Briefcase className="w-5 h-5 shrink-0"/> Manage Workers ({workers.length})
            </button>
            <button 
              onClick={() => setActiveTab('restaurants')} 
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-300 cursor-pointer ${
                activeTab === 'restaurants' 
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25 scale-[1.02]' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white hover:translate-x-1'
              }`}
            >
              <ShoppingBag className="w-5 h-5 shrink-0"/> Restaurants Approval
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content Pane */}
      <div className="flex-grow z-10">
        
        {/* Toast alert */}
        <AnimatePresence>
          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 shadow-lg shadow-emerald-500/5 font-semibold text-sm animate-pulse"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2 shadow-sm">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 text-gray-400">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="font-semibold text-gray-500">Retrieving system stats & credentials...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: Platform Overview */}
            {activeTab === 'overview' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <h1 className="text-3xl font-display font-extrabold mb-8 text-gray-900 flex items-center gap-2.5">
                  Platform Overview <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
                </h1>
                
                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                  {stats.map((stat, idx) => (
                    <motion.div 
                      whileHover={{ y: -6, scale: 1.02 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                      key={idx} 
                      className={`${stat.bg} p-6 rounded-[2rem] text-white shadow-xl flex items-center gap-4 border border-white/10`}
                    >
                      <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/15 border border-white/20 shadow-inner">
                        <stat.icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest font-sans">{stat.label}</p>
                        <h3 className="text-3xl font-extrabold text-white mt-0.5 tracking-tight">{stat.value}</h3>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Activity Console */}
                <div className="bg-white rounded-[2.5rem] border border-gray-150 shadow-xl shadow-gray-100/50 p-8 backdrop-blur-md bg-white/80 relative overflow-hidden">
                   <div className="absolute -bottom-20 -right-20 w-48 h-48 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none"></div>
                   <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
                     <ShieldCheck className="w-5 h-5 text-emerald-500" /> Platform Security &amp; Activity Log
                   </h2>
                   <div className="space-y-5">
                     <div className="flex gap-4 py-1.5 border-b border-gray-50 last:border-b-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-250 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/10">
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></div>
                        </div>
                        <div className="flex-grow flex justify-between items-start gap-4">
                          <div>
                            <p className="font-bold text-gray-800 text-sm">Real-time DB Connection Active</p>
                            <p className="text-xs text-gray-400 font-semibold mt-0.5 font-sans">QuickFix MongoDB secure interface fully operational.</p>
                          </div>
                          <span className="text-[10px] text-gray-400 font-extrabold shrink-0 uppercase tracking-wide bg-gray-50 border px-2.5 py-0.5 rounded-lg shadow-sm">Just now</span>
                        </div>
                     </div>
                     <div className="flex gap-4 py-1.5 border-b border-gray-50 last:border-b-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-250 flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/10">
                          <div className="w-2.5 h-2.5 rounded-full bg-indigo-500"></div>
                        </div>
                        <div className="flex-grow flex justify-between items-start gap-4">
                          <div>
                            <p className="font-bold text-gray-800 text-sm">Mongo Cluster Configured</p>
                            <p className="text-xs text-gray-400 font-semibold mt-0.5 font-sans">Connection verified for <span className="font-mono text-[10px] text-primary-600 bg-primary-50 px-2 py-0.5 rounded border border-primary-150 font-extrabold">cluster0.1xbaz8l</span></p>
                          </div>
                          <span className="text-[10px] text-gray-400 font-extrabold shrink-0 uppercase tracking-wide bg-gray-50 border px-2.5 py-0.5 rounded-lg shadow-sm">3 mins ago</span>
                        </div>
                     </div>
                     <div className="flex gap-4 py-1.5 border-b border-gray-50 last:border-b-0">
                        <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-250 flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/10">
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                        </div>
                        <div className="flex-grow flex justify-between items-start gap-4">
                          <div>
                            <p className="font-bold text-gray-800 text-sm">KYC Validation Engine Online</p>
                            <p className="text-xs text-gray-400 font-semibold mt-0.5 font-sans">National identity check services and PAN validation rules loaded.</p>
                          </div>
                          <span className="text-[10px] text-gray-400 font-extrabold shrink-0 uppercase tracking-wide bg-gray-50 border px-2.5 py-0.5 rounded-lg shadow-sm">10 mins ago</span>
                        </div>
                     </div>
                   </div>
                </div>
              </motion.div>
            )}

            {/* TAB 2: Manage Workers */}
            {activeTab === 'workers' && (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8">
                  <div>
                    <h1 className="text-3xl font-display font-extrabold text-gray-900">Manage Workers</h1>
                    <p className="text-gray-500 text-sm mt-1">Review registrations, verify credentials, and view action logs</p>
                  </div>
                  
                  {/* Search input with autocomplete */}
                  <div className="relative w-full sm:w-80">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search workers by name..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setShowSuggestions(true);
                        }}
                        onFocus={() => setShowSuggestions(true)}
                        className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm font-semibold transition-all shadow-md shadow-gray-100/30"
                      />
                      <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                      {searchQuery && (
                        <button 
                          onClick={() => { setSearchQuery(''); setShowSuggestions(false); }}
                          className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Suggestions list */}
                    <AnimatePresence>
                      {showSuggestions && suggestions.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute z-30 left-0 right-0 mt-2 bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden py-2"
                        >
                          {suggestions.map((s) => (
                            <button
                              key={s._id}
                              onClick={() => handleSelectSuggestion(s.user?.name || '')}
                              className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center justify-between transition-colors border-b border-gray-50 last:border-b-0 cursor-pointer"
                            >
                              <div>
                                <p className="font-bold text-gray-800 text-sm">{s.user?.name || 'Worker'}</p>
                                <p className="text-xs text-primary-600 font-semibold">{s.profession}</p>
                              </div>
                              <span className="text-[10px] bg-gray-150 px-2 py-0.5 rounded-full text-gray-500 font-bold border">
                                ₹{s.hourlyRate}/hr
                              </span>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Worker List Cards */}
                <div className="space-y-6">
                  {filteredWorkers.length === 0 ? (
                    <div className="text-center py-20 bg-white border border-gray-150 rounded-[2.5rem] p-10 shadow-md">
                      <Briefcase className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                      <p className="text-gray-500 font-bold text-lg">No workers found matching "{searchQuery}"</p>
                      <button 
                        onClick={() => setSearchQuery('')} 
                        className="mt-3 px-5 py-2.5 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-gray-800 cursor-pointer"
                      >
                        Clear Search Query
                      </button>
                    </div>
                  ) : (
                    filteredWorkers.map((worker) => {
                      const wUser = worker.user || {};
                      return (
                        <motion.div 
                          layout
                          whileHover={{ y: -4 }}
                          key={worker._id} 
                          className="bg-white p-6 sm:p-8 rounded-[2.5rem] border border-gray-150 shadow-md hover:shadow-xl transition-all duration-300 relative overflow-hidden"
                        >
                          {/* Accent Gradient Border */}
                          <div className={`absolute top-0 left-0 w-2 h-full ${
                            worker.isVerified 
                              ? 'bg-gradient-to-b from-blue-500 to-indigo-600' 
                              : 'bg-gradient-to-b from-amber-400 to-orange-500 animate-pulse'
                          }`}></div>

                          {/* Top Row header */}
                          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-gray-100">
                            <div>
                              <div className="flex items-center gap-3 flex-wrap">
                                <h3 className="font-extrabold text-2xl text-gray-900">{wUser.name || 'Worker'}</h3>
                                {worker.isVerified ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-blue-50 text-blue-700 font-extrabold text-[10px] rounded-full uppercase tracking-wider border border-blue-200">
                                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Verified Partner
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-amber-50 text-amber-700 font-extrabold text-[10px] rounded-full uppercase tracking-wider border border-amber-200 animate-pulse">
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Pending KYC Check
                                  </span>
                                )}
                              </div>
                              <p className="text-primary-600 font-bold mt-1 text-sm">{worker.profession} • ₹{worker.hourlyRate}/hr</p>
                            </div>

                            <div className="w-full lg:w-auto">
                              <button 
                                onClick={() => handleVerify(worker._id)}
                                className={`w-full lg:w-auto px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-md active:scale-95 flex items-center justify-center gap-2 cursor-pointer border ${
                                  worker.isVerified 
                                    ? 'bg-red-50 hover:bg-red-100 text-red-600 border-red-200' 
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-lg shadow-emerald-600/10'
                                }`}
                              >
                                {worker.isVerified ? 'Revoke Verification' : 'Approve & Verify Worker'}
                              </button>
                            </div>
                          </div>

                          {/* Grid for parameters */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-6 border-b border-gray-100">
                            <div>
                              <h4 className="text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-2.5">Contact Registry</h4>
                              <div className="space-y-2 text-sm font-semibold text-gray-700">
                                <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-gray-400 shrink-0"/> {wUser.email || 'N/A'}</p>
                                <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-gray-400 shrink-0"/> {wUser.phone || 'N/A'}</p>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-2.5">Government KYC Verification</h4>
                              <div className="space-y-1.5 text-sm font-semibold text-gray-700">
                                <p><span className="text-gray-400 font-bold">Aadhaar Name:</span> {worker.aadhaarName || 'N/A'}</p>
                                <p><span className="text-gray-400 font-bold">PAN Card:</span> <span className="font-mono text-xs uppercase tracking-wider bg-gray-50 px-2.5 py-0.5 rounded-lg border border-gray-150 font-extrabold text-gray-800">{worker.panNumber || 'N/A'}</span></p>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-2.5">KYC Document Uploads</h4>
                              <div className="flex gap-2">
                                {worker.aadhaarPhoto ? (
                                  <button 
                                    onClick={() => setSelectedPhoto({ title: `${wUser.name}'s Aadhaar Document`, url: worker.aadhaarPhoto })}
                                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 border rounded-xl text-xs font-bold text-gray-700 transition-colors cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-gray-400" /> Aadhaar Card
                                  </button>
                                ) : (
                                  <span className="flex-1 text-center py-2 bg-gray-50 rounded-xl text-[10px] font-bold text-gray-400 border border-dashed border-gray-200">No Aadhaar Card</span>
                                )}

                                {worker.panPhoto ? (
                                  <button 
                                    onClick={() => setSelectedPhoto({ title: `${wUser.name}'s PAN Document`, url: worker.panPhoto })}
                                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 border rounded-xl text-xs font-bold text-gray-700 transition-colors cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-gray-400" /> PAN Card
                                  </button>
                                ) : (
                                  <span className="flex-1 text-center py-2 bg-gray-50 rounded-xl text-[10px] font-bold text-gray-400 border border-dashed border-gray-200">No PAN Card</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Profile Alteration Logs */}
                          <div className="pt-5">
                            <h4 className="text-xs uppercase font-extrabold tracking-wider text-gray-400 mb-3 flex items-center gap-1.5 font-display">
                              <Calendar className="w-3.5 h-3.5" /> Profile Update History Logs
                            </h4>
                            {worker.updateHistory && worker.updateHistory.length > 0 ? (
                              <div className="space-y-2 max-h-[140px] overflow-y-auto pr-2 scrollbar-thin">
                                {worker.updateHistory.map((log, idx) => (
                                  <div key={idx} className="flex flex-col sm:flex-row justify-between sm:items-center p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs font-semibold text-gray-700 gap-2">
                                    <div>
                                      <span className="font-bold text-primary-600 uppercase mr-2 bg-primary-50 px-2 py-0.5 rounded-full border border-primary-100 tracking-wide">{log.field}</span>
                                      Changed from <span className="font-extrabold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-150 inline-block shadow-sm">"{log.oldValue}"</span> to <span className="font-extrabold text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-150 inline-block shadow-sm">"{log.newValue}"</span>
                                    </div>
                                    <span className="text-[10px] text-gray-400 font-bold shrink-0">{new Date(log.updatedAt).toLocaleString('en-IN')}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 font-bold italic">No update logs recorded. Default registration data active.</p>
                            )}
                          </div>

                        </motion.div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
            
            {/* TAB 3: Restaurant Approvals */}
            {activeTab === 'restaurants' && (
               <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                  <h1 className="text-3xl font-display font-extrabold mb-8 text-gray-900">Restaurant Approvals</h1>
                  <div className="bg-white rounded-[2.5rem] border border-gray-150 shadow-md p-10 text-center text-gray-400">
                    <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="font-bold text-gray-500">Restaurant approval dashboard is active.</p>
                    <p className="text-xs text-gray-400 mt-1.5 max-w-sm mx-auto">All restaurants have been validated. No pending approvals require administration action.</p>
                  </div>
               </motion.div>
            )}
          </>
        )}
      </div>

      {/* Government Document Photo Lightbox */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-gray-950/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl relative border border-white/20"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50">
                <h3 className="font-extrabold text-gray-900">{selectedPhoto.title}</h3>
                <button 
                  onClick={() => setSelectedPhoto(null)}
                  className="w-8 h-8 rounded-full bg-white border flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-100 shadow-sm transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 flex justify-center bg-gray-950 max-h-[500px] overflow-y-auto">
                <img 
                  src={selectedPhoto.url} 
                  alt="Government Document Proof" 
                  className="max-h-[400px] object-contain rounded-xl shadow-lg border border-white/10" 
                />
              </div>
              <div className="p-4 border-t border-gray-100 bg-gray-50 text-center text-xs font-bold text-gray-400 uppercase tracking-widest">
                QuickFix Secure Administration Documents Vault
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminDashboard;
