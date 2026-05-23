import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Star, ShieldCheck, Clock, MapPin, CheckCircle2, Loader, Wrench } from 'lucide-react';

const WorkerProfile = () => {
  const { id } = useParams();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);

  const getWorkerAvatar = (worker) => {
    if (worker?.user?.avatar && (worker.user.avatar.startsWith('data:image') || worker.user.avatar.startsWith('http'))) {
      return worker.user.avatar;
    }
    const seed = worker?.user?.avatar || worker?.user?.name || 'Worker';
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  };
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchWorker = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`/api/workers/${id}`);
        setWorker(res.data);
      } catch (err) {
        console.error('Error loading worker profile:', err);
        setError('Failed to load professional profile details.');
      } finally {
        setLoading(false);
      }
    };
    fetchWorker();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 py-24">
        <Loader className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-semibold text-gray-500">Loading professional's verified profile...</p>
      </div>
    );
  }

  if (error || !worker) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-24">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-red-100 shadow-xl text-center">
          <Wrench className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Profile Not Found</h2>
          <p className="text-gray-500 mb-6">{error || 'Could not retrieve worker details. Please try again.'}</p>
          <Link to="/services" className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-bold shadow-md shadow-gray-900/10 transition-all active:scale-95">Return to Services</Link>
        </div>
      </div>
    );
  }

  const workerName = worker.user?.name || 'Professional Partner';
  const completedJobs = worker.completedJobs || 0;
  const rating = worker.rating || 5.0;
  const numReviews = worker.numReviews || 0;
  const hourlyRate = worker.hourlyRate || 0;
  const bio = worker.bio || 'Verified QuickFix service professional dedicated to providing high-quality domestic and commercial repairs.';
  const skills = worker.skills && worker.skills.length > 0 ? worker.skills : [worker.profession, 'Maintenance', 'Emergency Service', 'Installation'];
  const city = worker.location?.city || 'India';

  return (
    <div className="pt-24 pb-20 px-6 max-w-5xl mx-auto">
      <div className="bg-white rounded-[2.5rem] p-8 border border-gray-150 shadow-xl shadow-gray-100/50 mb-8">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="w-32 h-32 bg-gray-100 rounded-3xl overflow-hidden shrink-0 border">
             <img src={getWorkerAvatar(worker)} alt={workerName} className="w-full h-full object-cover" />
          </div>
          
          <div className="flex-grow w-full">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-4">
              <div>
                <h1 className="text-3xl font-display font-extrabold flex items-center gap-2 mb-1">
                  {workerName}
                  {worker.isVerified && <ShieldCheck className="w-6 h-6 text-green-500 shrink-0" />}
                </h1>
                <p className="text-xl text-primary-600 font-bold">{worker.profession}</p>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-3xl font-extrabold text-gray-950">₹{hourlyRate}<span className="text-lg text-gray-500 font-normal">/hr</span></div>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 mb-6">
              <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm">
                <Star className="w-5 h-5 text-yellow-500 fill-current" /> 
                <span>{rating.toFixed(1)}</span> <span className="text-gray-400 font-normal">({numReviews} reviews)</span>
              </div>
              <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-blue-500" /> 
                <span>{completedJobs}</span> <span className="text-gray-400 font-normal">jobs completed</span>
              </div>
              <div className="flex items-center gap-2 text-gray-700 font-semibold text-sm">
                <MapPin className="w-5 h-5 text-red-500" /> 
                <span>{city}</span>
              </div>
            </div>

            <p className="text-gray-600 leading-relaxed mb-6 font-medium">
              {bio}
            </p>

            <div className="mb-8">
              <h3 className="font-bold text-gray-900 mb-3">Skills &amp; Expertise</h3>
              <div className="flex flex-wrap gap-2">
                {skills.map(skill => (
                  <span key={skill} className="px-3.5 py-1.5 bg-gray-50 text-gray-700 border rounded-xl text-sm font-semibold">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <Link to={`/book/${worker._id}`} className="inline-flex items-center justify-center gap-2 w-full md:w-auto px-10 py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-2xl font-bold text-lg hover:shadow-lg transition-all shadow-md shadow-primary-600/20 active:scale-95 cursor-pointer">
              <Clock className="w-5 h-5" />
              Book Now
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerProfile;
