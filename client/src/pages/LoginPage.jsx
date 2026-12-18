import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../redux/authSlice';
import axios from 'axios';
import { Mail, Lock, Wrench, ArrowRight } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { accessToken, refreshToken, ...userPayload } = response.data;
      const role = userPayload.role;
      
      dispatch(setCredentials({
        user: userPayload,
        token: accessToken,
        refreshToken
      }));
      setLoading(false);
      
      // Navigate to correct dashboard based on role
      if (role === 'worker') navigate('/worker');
      else if (role === 'delivery') navigate('/delivery');
      else if (role === 'admin') navigate('/admin');
      else navigate('/account');
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Invalid email or password. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-24">
      <div className="w-full max-w-5xl bg-white rounded-[2.5rem] shadow-2xl shadow-gray-200/50 flex overflow-hidden border border-gray-100">
        
        {/* Left Side - Image/Branding */}
        <div className="hidden lg:flex w-1/2 bg-gray-900 relative items-center justify-center p-12 overflow-hidden">
           <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary-500 via-gray-900 to-gray-900"></div>
           <div className="relative z-10 text-center text-white">
             <div className="w-20 h-20 bg-primary-600 rounded-3xl mx-auto flex items-center justify-center mb-8 shadow-xl shadow-primary-600/30">
                <Wrench className="w-10 h-10" />
             </div>
             <h2 className="text-4xl font-display font-bold mb-4">Welcome Back</h2>
             <p className="text-gray-400 text-lg max-w-sm mx-auto">Access your dashboard to track your orders, manage bookings, and more.</p>
           </div>
        </div>

        {/* Right Side - Form */}
        <div className="w-full lg:w-1/2 p-8 md:p-16 flex flex-col justify-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-display font-extrabold mb-2 text-gray-900">Sign in to QuickFix</h1>
            <p className="text-gray-500 mb-8">Enter your details to proceed.</p>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }} 
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2"
              >
                <span>⚠️</span>
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <input 
                    type="email" 
                    required 
                    value={email}
                    disabled={loading}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all disabled:opacity-60" 
                    placeholder="you@example.com" 
                  />
                  <Mail className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-gray-700">Password</label>
                  <a href="#" className="text-sm font-bold text-primary-600 hover:text-primary-700">Forgot password?</a>
                </div>
                <div className="relative">
                  <input 
                    type="password" 
                    required 
                    value={password}
                    disabled={loading}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all disabled:opacity-60" 
                    placeholder="••••••••" 
                  />
                  <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-4 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-gray-900/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Signing In...' : 'Sign In'} <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            <p className="text-center mt-8 text-gray-600">
              Don't have an account? <Link to="/register" className="font-bold text-primary-600 hover:text-primary-700">Sign up now</Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
