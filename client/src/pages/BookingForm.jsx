import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import axios from 'axios';

const BookingForm = () => {
  const { workerId } = useParams();
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  const [worker, setWorker] = useState(null);
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    description: '',
    estimatedHours: 1
  });
  const [address, setAddress] = useState(user?.addresses?.[0]?.street || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchWorker = async () => {
      try {
        const response = await axios.get(`/api/workers/${workerId}`);
        setWorker(response.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load worker details.');
      }
    };
    fetchWorker();
  }, [workerId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please log in to book a service.');
      navigate('/login');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const scheduledAt = new Date(`${formData.date}T${formData.time}`);
      
      await axios.post('/api/bookings/service', {
        workerId,
        serviceType: worker?.profession || 'General',
        description: formData.description,
        scheduledAt,
        estimatedHours: Number(formData.estimatedHours) || 1,
        address: {
          street: address,
          city: worker?.location?.city || user?.addresses?.[0]?.city || 'Bengaluru',
          lat: user?.addresses?.[0]?.lat || 12.9716,
          lng: user?.addresses?.[0]?.lng || 77.5946
        }
      });

      setLoading(false);
      alert('Booking Confirmed Successfully!');
      navigate('/account');
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Failed to create service booking. Please try again.');
    }
  };

  const workerRate = worker?.hourlyRate || 400;
  const workerName = worker?.user?.name || 'Worker';

  return (
    <div className="pt-24 pb-20 px-6 max-w-3xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-8 border border-gray-100 shadow-xl shadow-gray-100/50"
      >
        <h1 className="text-3xl font-display font-extrabold mb-2">Book Service</h1>
        <p className="text-gray-500 mb-6 font-medium">Book service from professional: <span className="text-primary-600 font-bold">{workerName}</span> ({worker?.profession || 'General'})</p>
        
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
              <input 
                type="date" 
                required 
                min={new Date().toISOString().split('T')[0]}
                disabled={loading}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 text-sm font-medium" 
                onChange={e => setFormData({...formData, date: e.target.value})} 
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Time</label>
              <input 
                type="time" 
                required 
                disabled={loading}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 text-sm font-medium"
                onChange={e => setFormData({...formData, time: e.target.value})} 
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Service Address</label>
            <textarea 
              required 
              rows="2" 
              value={address}
              disabled={loading}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 text-sm font-medium"
              onChange={e => setAddress(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Describe the Issue</label>
            <textarea 
              required 
              rows="3" 
              disabled={loading}
              placeholder="e.g. Water leak in kitchen sink, please fix immediately..."
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 text-sm font-medium"
              onChange={e => setFormData({...formData, description: e.target.value})}
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Estimated Hours</label>
            <input 
              type="number" 
              min="1" 
              max="10" 
              required 
              disabled={loading}
              value={formData.estimatedHours}
              className="w-full md:w-1/3 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:opacity-60 text-sm font-medium"
              onChange={e => setFormData({...formData, estimatedHours: e.target.value})} 
            />
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl mt-8">
            <h3 className="font-bold text-lg mb-4">Price Preview</h3>
            <div className="flex justify-between mb-2 text-gray-600 font-semibold text-sm">
              <span>Hourly Rate</span>
              <span>₹{workerRate}</span>
            </div>
            <div className="flex justify-between mb-4 text-gray-600 font-semibold text-sm">
              <span>Estimated Hours</span>
              <span>x {formData.estimatedHours}</span>
            </div>
            <div className="flex justify-between font-bold text-xl pt-4 border-t border-gray-200">
              <span>Total Estimated</span>
              <span className="text-primary-600">₹{workerRate * formData.estimatedHours}</span>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold text-lg hover:bg-gray-800 transition-colors shadow-lg shadow-gray-900/20 disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Processing...' : 'Confirm Booking'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default BookingForm;
