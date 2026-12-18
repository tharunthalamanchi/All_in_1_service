import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Star, MapPin, ShieldCheck, Loader } from 'lucide-react';

const ServicesPage = () => {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');

  const getWorkerAvatar = (worker) => {
    if (worker?.user?.avatar && (worker.user.avatar.startsWith('data:image') || worker.user.avatar.startsWith('http'))) {
      return worker.user.avatar;
    }
    const seed = worker?.user?.avatar || worker?.user?.name || 'Worker';
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  };

  const professions = ['All', 'Plumber', 'Electrician', 'Welder', 'Carpenter', 'Painter', 'Cleaner', 'AC Technician', 'Mason', 'Gardener'];

  useEffect(() => {
    let cancelled = false;
    const fetchWorkers = async () => {
      try {
        const res = await axios.get('/api/workers');
        if (!cancelled) {
          setWorkers(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Error fetching workers:', err);
        if (!cancelled) {
          setError('Unable to load professionals right now. Please try again shortly.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchWorkers();
    return () => { cancelled = true; };
  }, []);

  const filteredWorkers = filter === 'All' ? workers : workers.filter(w => w.profession === filter);

  return (
    <div className="pt-24 pb-20 px-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-display font-extrabold mb-3">Hire Top Professionals</h1>
          <p className="text-gray-600 text-lg">Verified experts for your home repairs.</p>
        </div>
        
        <div className="mt-6 md:mt-0 flex flex-wrap gap-2 max-w-2xl justify-end">
          {professions.map(prof => (
            <button 
              key={prof}
              onClick={() => setFilter(prof)}
              className={`px-5 py-2 rounded-full font-medium transition-colors text-sm ${filter === prof ? 'bg-primary-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 cursor-pointer'}`}
            >
              {prof}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader className="w-10 h-10 text-primary-500 animate-spin mb-4" />
          <p className="font-semibold text-gray-500">Finding professional workers nearby...</p>
        </div>
      ) : filteredWorkers.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-gray-100 text-center text-gray-500 shadow-sm">
          <p className="font-bold text-lg text-gray-800 mb-1">No professionals found for &ldquo;{filter}&rdquo;</p>
          <p className="text-sm">Try selecting another category or check back soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredWorkers.map((worker, idx) => {
            const workerName = worker.user?.name || 'Professional Partner';
            const city = worker.location?.city || 'India';
            
            return (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={worker._id} 
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-lg shadow-gray-100/50 hover:shadow-xl transition-all group relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-16 h-16 bg-gray-100 rounded-2xl overflow-hidden border">
                    <img src={getWorkerAvatar(worker)} alt={workerName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-1 rounded-lg font-bold text-sm">
                      <Star className="w-4 h-4 fill-current" /> {worker.rating || 5.0}
                    </div>
                    <span className="text-xs text-gray-500 mt-1">({worker.numReviews || 0} reviews)</span>
                  </div>
                </div>
                
                <h3 className="text-xl font-bold flex items-center gap-2">
                  {workerName}
                  {worker.isVerified && <ShieldCheck className="w-5 h-5 text-green-500" />}
                </h3>
                <p className="text-primary-600 font-medium mb-4">{worker.profession}</p>
                
                <div className="space-y-2 mb-6">
                  <div className="flex items-center gap-2 text-gray-600 text-sm font-semibold">
                    <MapPin className="w-4 h-4 text-gray-400" /> {city}
                  </div>
                  <div className="flex items-center justify-between text-gray-950 font-bold">
                    <span>Rate</span>
                    <span>₹{worker.hourlyRate}/hr</span>
                  </div>
                </div>

                <Link to={`/services/${worker._id}`} className="block w-full py-3 text-center bg-gray-50 hover:bg-gray-950 text-gray-900 hover:text-white rounded-xl font-semibold transition-colors cursor-pointer">
                  View Profile
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ServicesPage;
