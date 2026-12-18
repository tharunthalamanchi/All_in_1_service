import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { User, Mail, Lock, Phone, Wrench, ArrowRight, MapPin, Bike, CreditCard } from 'lucide-react';
import { setCredentials } from '../redux/authSlice';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
    vehicle: 'Bike',
    licenseNumber: ''
  });
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [isLocating, setIsLocating] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const getPasswordStrength = (pass) => {
    let score = 0;
    const checks = {
      length: pass.length >= 8,
      upper: /[A-Z]/.test(pass),
      lower: /[a-z]/.test(pass),
      number: /[0-9]/.test(pass),
      special: /[@$!%*?&]/.test(pass)
    };

    if (checks.length) score++;
    if (checks.upper) score++;
    if (checks.lower) score++;
    if (checks.number) score++;
    if (checks.special) score++;

    return { score, checks };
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
        setCoords({ lat: latitude, lng: longitude });

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await response.json();
          if (data && data.display_name) {
            setAddress(data.display_name);
          } else {
            setAddress(`Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
          }
        } catch (err) {
          console.error(err);
          setAddress(`Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`);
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

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.role === 'worker') {
      navigate('/worker-register');
      return;
    }

    // Ensure strong password
    const strength = getPasswordStrength(formData.password);
    if (strength.score < 5) {
      setError('Please create a strong password meeting all criteria.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/auth/register', {
        ...formData,
        address: formData.role === 'user' ? address : undefined,
        lat: formData.role === 'user' ? coords.lat : undefined,
        lng: formData.role === 'user' ? coords.lng : undefined,
        vehicle: formData.role === 'delivery' ? formData.vehicle : undefined,
        licenseNumber: formData.role === 'delivery' ? formData.licenseNumber : undefined
      });
      const { accessToken, refreshToken, ...userPayload } = response.data;
      dispatch(setCredentials({
        user: userPayload,
        token: accessToken,
        refreshToken
      }));
      setLoading(false);
      navigate(userPayload.role === 'delivery' ? '/delivery' : '/account');
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-24">
      <div className="w-full max-w-5xl bg-white rounded-[2.5rem] shadow-2xl shadow-gray-200/50 flex overflow-hidden border border-gray-100 flex-row-reverse">

        {/* Right Side - Image/Branding */}
        <div className="hidden lg:flex w-1/2 bg-gray-900 relative items-center justify-center p-12 overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-secondary-500 via-gray-900 to-gray-900"></div>
          <div className="relative z-10 text-center text-white">
            <div className="w-20 h-20 bg-secondary-600 rounded-3xl mx-auto flex items-center justify-center mb-8 shadow-xl shadow-secondary-600/30">
              <Wrench className="w-10 h-10" />
            </div>
            <h2 className="text-4xl font-display font-bold mb-4">Join QuickFix</h2>
            <p className="text-gray-400 text-lg max-w-sm mx-auto">Become part of the fastest growing network for home services and food delivery.</p>
          </div>
        </div>

        {/* Left Side - Form */}
        <div className="w-full lg:w-1/2 p-8 md:p-16 flex flex-col justify-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-display font-extrabold mb-2 text-gray-900">Create an Account</h1>
            <p className="text-gray-500 mb-8">Sign up to get started.</p>

            <form onSubmit={handleRegister} className="space-y-5">

              <div className="grid grid-cols-3 gap-3">
                <label className="cursor-pointer">
                  <input type="radio" name="role" value="user" checked={formData.role === 'user'} onChange={() => setFormData({ ...formData, role: 'user' })} className="peer sr-only" />
                  <div className="text-center py-3 px-2 rounded-xl border-2 border-gray-100 peer-checked:border-primary-600 peer-checked:bg-primary-50 font-bold text-sm text-gray-600 peer-checked:text-primary-700 transition-all">Customer</div>
                </label>
                <label className="cursor-pointer">
                  <input type="radio" name="role" value="worker" checked={formData.role === 'worker'} onChange={() => setFormData({ ...formData, role: 'worker' })} className="peer sr-only" />
                  <div className="text-center py-3 px-2 rounded-xl border-2 border-gray-100 peer-checked:border-primary-600 peer-checked:bg-primary-50 font-bold text-sm text-gray-600 peer-checked:text-primary-700 transition-all">Worker</div>
                </label>
                <label className="cursor-pointer">
                  <input type="radio" name="role" value="delivery" checked={formData.role === 'delivery'} onChange={() => setFormData({ ...formData, role: 'delivery' })} className="peer sr-only" />
                  <div className="text-center py-3 px-2 rounded-xl border-2 border-gray-100 peer-checked:border-primary-600 peer-checked:bg-primary-50 font-bold text-sm text-gray-600 peer-checked:text-primary-700 transition-all">Delivery</div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                <div className="relative">
                  <input type="text" required onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm font-medium" placeholder="John Doe" />
                  <User className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <input type="email" required onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm font-medium" placeholder="you@example.com" />
                  <Mail className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              {formData.role === 'user' && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-gray-700">Full Address</label>
                    <button
                      type="button"
                      disabled={isLocating}
                      onClick={handleGetLocation}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100/85 px-3 py-1.5 rounded-full transition-colors active:scale-95 cursor-pointer disabled:opacity-60"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {isLocating ? 'Locating...' : 'Use Current Location'}
                    </button>
                  </div>
                  <div className="relative">
                    <textarea
                      required
                      rows="2"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full pl-4 pr-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all resize-none font-medium text-sm"
                      placeholder="Enter your complete home address..."
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm font-medium"
                    placeholder="9876543215"
                  />
                  <Phone className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm font-medium"
                    placeholder="••••••••"
                  />
                  <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
                {formData.password && (
                  <div className="mt-3 space-y-3">
                    <div className="flex gap-1.5 h-1.5 rounded-full overflow-hidden">
                      {[1, 2, 3, 4, 5].map((level) => {
                        const score = getPasswordStrength(formData.password).score;
                        let barColor = 'bg-gray-200';
                        if (level <= score) {
                          if (score <= 1) barColor = 'bg-red-500';
                          else if (score <= 3) barColor = 'bg-amber-500';
                          else barColor = 'bg-emerald-500';
                        }
                        return <div key={level} className={`flex-1 rounded-full transition-all duration-300 ${barColor}`} />;
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold text-gray-500">
                      <div className={`flex items-center gap-1.5 ${getPasswordStrength(formData.password).checks.length ? 'text-emerald-600' : ''}`}>
                        <span>{getPasswordStrength(formData.password).checks.length ? '✅' : '❌'}</span> Min 8 chars
                      </div>
                      <div className={`flex items-center gap-1.5 ${getPasswordStrength(formData.password).checks.upper ? 'text-emerald-600' : ''}`}>
                        <span>{getPasswordStrength(formData.password).checks.upper ? '✅' : '❌'}</span> Uppercase
                      </div>
                      <div className={`flex items-center gap-1.5 ${getPasswordStrength(formData.password).checks.lower ? 'text-emerald-600' : ''}`}>
                        <span>{getPasswordStrength(formData.password).checks.lower ? '✅' : '❌'}</span> Lowercase
                      </div>
                      <div className={`flex items-center gap-1.5 ${getPasswordStrength(formData.password).checks.number ? 'text-emerald-600' : ''}`}>
                        <span>{getPasswordStrength(formData.password).checks.number ? '✅' : '❌'}</span> Number
                      </div>
                      <div className={`flex items-center gap-1.5 ${getPasswordStrength(formData.password).checks.special ? 'text-emerald-600' : ''}`}>
                        <span>{getPasswordStrength(formData.password).checks.special ? '✅' : '❌'}</span> Special char
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {formData.role === 'delivery' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 border-t border-gray-100 pt-5 mt-2">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Vehicle Type</label>
                    <div className="relative">
                      <select
                        value={formData.vehicle}
                        onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
                        className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all appearance-none cursor-pointer text-sm font-medium"
                      >
                        {['Bike', 'Scooter', 'Cycle'].map(v => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                      <Bike className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Driving License Number</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={formData.licenseNumber}
                        onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value.toUpperCase() })}
                        className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all text-sm font-medium uppercase"
                        placeholder="KA01AB1234"
                      />
                      <CreditCard className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    </div>
                  </div>
                </motion.div>
              )}

              {formData.role === 'worker' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-t border-gray-100 pt-5 mt-2">
                  <div className="bg-secondary-50 border-2 border-secondary-200 rounded-2xl p-5">
                    <p className="font-bold text-secondary-800 mb-1">Registering as a Service Worker?</p>
                    <p className="text-sm text-secondary-700 mb-4">
                      Workers require KYC verification (Aadhaar &amp; PAN) and Terms &amp; Conditions acceptance.
                      Use the dedicated Worker Registration flow to complete your onboarding.
                    </p>
                    <Link to="/worker-register" className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary-600 hover:bg-secondary-700 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-secondary-600/30 active:scale-[0.98]">
                      Go to Worker Registration <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </motion.div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold rounded-2xl flex items-center gap-2"
                >
                  <span>⚠️</span>
                  <span>{error}</span>
                </motion.div>
              )}

              {formData.role !== 'worker' && (
                <button
                  type="submit"
                  disabled={loading || getPasswordStrength(formData.password).score < 5}
                  className="w-full mt-2 py-4 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-gray-900/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Creating Account...' : 'Create Account'} <ArrowRight className="w-5 h-5" />
                </button>
              )}
            </form>

            <p className="text-center mt-8 text-gray-600">
              Already have an account? <Link to="/login" className="font-bold text-primary-600 hover:text-primary-700">Sign in</Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;

