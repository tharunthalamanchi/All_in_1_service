import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, Wrench, ArrowRight, Briefcase, IndianRupee } from 'lucide-react';

const RegisterPage = () => {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', password: '', role: 'user', profession: 'Plumber', hourlyRate: '' });
  const navigate = useNavigate();

  const handleRegister = (e) => {
    e.preventDefault();
    alert('Account created successfully!');
    navigate('/login');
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
              
              <div className="flex gap-4">
                <label className="flex-1 cursor-pointer">
                  <input type="radio" name="role" value="user" checked={formData.role === 'user'} onChange={() => setFormData({...formData, role: 'user'})} className="peer sr-only" />
                  <div className="text-center py-3 rounded-xl border-2 border-gray-100 peer-checked:border-primary-600 peer-checked:bg-primary-50 font-bold text-gray-600 peer-checked:text-primary-700 transition-all">Customer</div>
                </label>
                <label className="flex-1 cursor-pointer">
                  <input type="radio" name="role" value="worker" checked={formData.role === 'worker'} onChange={() => setFormData({...formData, role: 'worker'})} className="peer sr-only" />
                  <div className="text-center py-3 rounded-xl border-2 border-gray-100 peer-checked:border-primary-600 peer-checked:bg-primary-50 font-bold text-gray-600 peer-checked:text-primary-700 transition-all">Worker</div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                <div className="relative">
                  <input type="text" required onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="John Doe" />
                  <User className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <input type="email" required onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="you@example.com" />
                  <Mail className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
                <div className="relative">
                  <input type="tel" required onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="9876543210" />
                  <Phone className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <input type="password" required onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="••••••••" />
                  <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              {formData.role === 'worker' && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-5 border-t border-gray-100 pt-5 mt-2">
                  <div className="bg-secondary-50 border-2 border-secondary-200 rounded-2xl p-5">
                    <p className="font-bold text-secondary-800 mb-1">🔧 Registering as a Worker?</p>
                    <p className="text-sm text-secondary-700 mb-3">
                      Workers require additional KYC verification (Aadhaar &amp; PAN) and must accept our Terms &amp; Conditions.
                      Please use the dedicated Worker Registration form for the full process.
                    </p>
                    <Link to="/worker-register" className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary-600 hover:bg-secondary-700 text-white rounded-xl font-bold text-sm transition-all shadow-md shadow-secondary-600/30 active:scale-[0.98]">
                      Go to Worker Registration →
                    </Link>
                  </div>

                  <h3 className="font-bold text-gray-900">Worker Details (Quick)</h3>
                  
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Profession</label>
                    <div className="relative">
                      <select required onChange={(e) => setFormData({...formData, profession: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all appearance-none cursor-pointer">
                        {['Plumber', 'Electrician', 'Welder', 'Carpenter', 'Painter', 'Cleaner', 'AC Technician', 'Mason', 'Gardener'].map(prof => (
                           <option key={prof} value={prof}>{prof}</option>
                        ))}
                      </select>
                      <Briefcase className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Hourly Rate (₹)</label>
                    <div className="relative">
                      <input type="number" min="100" required onChange={(e) => setFormData({...formData, hourlyRate: e.target.value})} className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-primary-500 outline-none transition-all" placeholder="400" />
                      <IndianRupee className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    </div>
                  </div>
                </motion.div>
              )}

              <button type="submit" className="w-full mt-2 py-4 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-colors shadow-lg shadow-gray-900/20 active:scale-[0.98]">
                Create Account <ArrowRight className="w-5 h-5" />
              </button>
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
