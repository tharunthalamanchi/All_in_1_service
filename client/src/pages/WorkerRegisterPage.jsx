import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  User, Mail, Lock, Phone, Wrench, ArrowRight, Briefcase,
  IndianRupee, CreditCard, FileText, Eye, EyeOff, ShieldCheck,
  AlertTriangle, CheckCircle2, ChevronRight, BadgeCheck, ClipboardList
} from 'lucide-react';
import axios from 'axios';
import { setCredentials } from '../redux/authSlice';

const PROFESSIONS = [
  'Plumber', 'Electrician', 'Welder', 'Carpenter',
  'Painter', 'Cleaner', 'AC Technician', 'Mason', 'Gardener'
];

const TERMS = [
  {
    icon: '💸',
    title: 'Financial Liability for Lost or Damaged Orders',
    desc: 'If an order or job assigned to you is lost, damaged, or not completed, you are solely responsible and must compensate the full value to the customer. Deductions will be made from your pending earnings.'
  },
  {
    icon: '🔁',
    title: 'Refund & Deduction Policy',
    desc: 'In the event of a customer complaint resulting in a refund, the refund amount will be deducted directly from your earnings without prior notice. Repeated refunds may lead to account suspension.'
  },
  {
    icon: '⏱️',
    title: 'Timely Service Completion',
    desc: 'You must complete assigned jobs within the agreed timeframe. Repeated delays, no-shows, or cancellations without valid reason will result in account penalties, rating reduction, or deactivation.'
  },
  {
    icon: '🤝',
    title: 'Professional Conduct',
    desc: 'You must maintain professional and respectful behaviour at all times. Any report of misconduct, harassment, verbal abuse, or unprofessional conduct will lead to immediate account suspension and possible legal action.'
  },
  {
    icon: '🪪',
    title: 'Carry Valid Identification',
    desc: 'You must carry your original Aadhaar card and PAN card at all times while on duty. QuickFix reserves the right to verify your identity at any time. Failure to produce valid ID may result in assignment rejection.'
  },
  {
    icon: '🔧',
    title: 'Tools & Equipment Responsibility',
    desc: 'You are responsible for bringing all necessary tools and equipment required for your trade. Any damage caused due to improper or faulty tools will be your liability and may be deducted from your earnings.'
  },
  {
    icon: '🚫',
    title: 'Zero Tolerance for Fraud',
    desc: 'Any attempt to manipulate ratings, commit fraud, misuse customer information, or create fake reviews will result in immediate permanent ban from the platform and may attract legal proceedings.'
  },
  {
    icon: '📊',
    title: 'Platform Commission & Earnings',
    desc: 'QuickFix will deduct a platform commission of 10–20% from every job completed. The exact commission rate will be communicated at the time of order assignment. All earnings are subject to applicable taxes.'
  },
  {
    icon: '📋',
    title: 'Order Acceptance Policy',
    desc: 'You must accept or reject orders within the specified time window. Accepting an order and not arriving at the job site without prior notice is considered a violation and will attract penalty charges.'
  },
  {
    icon: '🔒',
    title: 'Data Privacy & Confidentiality',
    desc: 'You must not share, disclose, or misuse any customer data, contact details, or address information obtained through the platform. Any breach of customer privacy will result in immediate termination and legal action.'
  }
];

const WorkerRegisterPage = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    aadhaarName: '',
    panNumber: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    profession: 'Plumber',
    hourlyRate: ''
  });
  const [aadhaarPhoto, setAadhaarPhoto] = useState('');
  const [panPhoto, setPanPhoto] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e, setPhoto) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStep1 = (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!strongPasswordRegex.test(formData.password)) {
      setError('Password must be 8+ chars with uppercase, lowercase, number, and special character (@$!%*?&).');
      return;
    }
    const panRegex = /^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/;
    if (!panRegex.test(formData.panNumber)) {
      setError('Invalid PAN number. Format must be like: ABCDE1234F');
      return;
    }
    if (formData.phone.length !== 10 || !/^\d+$/.test(formData.phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!aadhaarPhoto) {
      setError('Please upload a photo of your Aadhaar card for KYC verification.');
      return;
    }
    if (!panPhoto) {
      setError('Please upload a photo of your PAN card for KYC verification.');
      return;
    }

    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!termsAccepted) {
      setError('You must read and accept all Terms & Conditions to register.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/register-worker', {
        name: formData.name,
        aadhaarName: formData.aadhaarName,
        panNumber: formData.panNumber.toUpperCase(),
        phone: formData.phone,
        email: formData.email,
        password: formData.password,
        profession: formData.profession,
        hourlyRate: Number(formData.hourlyRate),
        termsAccepted: true,
        aadhaarPhoto,
        panPhoto
      });
      const { accessToken, refreshToken, ...userPayload } = res.data;
      dispatch(setCredentials({
        user: userPayload,
        token: accessToken,
        refreshToken
      }));
      navigate('/worker');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center bg-gray-50 px-4 py-24">
      <div className="w-full max-w-2xl">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 bg-secondary-600 rounded-2xl shadow-lg shadow-secondary-600/30 mb-4">
            <Wrench className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-display font-extrabold text-gray-900">Worker Registration</h1>
          <p className="text-gray-500 mt-2">Join QuickFix as a skilled professional</p>
        </motion.div>

        {/* Step Progress */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${step === 1 ? 'bg-secondary-600 text-white shadow-lg shadow-secondary-600/30' : 'bg-green-100 text-green-700'}`}>
            {step > 1 ? <CheckCircle2 className="w-4 h-4" /> : <span>1</span>}
            Personal Details
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all ${step === 2 ? 'bg-secondary-600 text-white shadow-lg shadow-secondary-600/30' : 'bg-gray-100 text-gray-500'}`}>
            <span>2</span>
            Terms &amp; Conditions
          </div>
        </div>

        {/* Card */}
        <motion.div
          key={step}
          initial={{ opacity: 0, x: step === 1 ? -30 : 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="bg-white rounded-[2rem] shadow-2xl shadow-gray-200/60 border border-gray-100 overflow-hidden"
        >

          {/* ── STEP 1: Personal Details ── */}
          {step === 1 && (
            <form onSubmit={handleStep1} className="p-8 md:p-12 space-y-6">
              <div>
                <h2 className="text-xl font-display font-bold text-gray-900 flex items-center gap-2">
                  <User className="w-5 h-5 text-secondary-600" /> Identity &amp; Contact
                </h2>
                <p className="text-sm text-gray-500 mt-1">All fields are mandatory for KYC verification</p>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name (Display Name)</label>
                <div className="relative">
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                    placeholder="Ravi Kumar"
                  />
                  <User className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              {/* Aadhaar Name */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Name as per Aadhaar Card
                  <span className="ml-2 text-xs font-normal text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-full">KYC Required</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="aadhaarName"
                    required
                    value={formData.aadhaarName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                    placeholder="As printed on your Aadhaar card"
                  />
                  <BadgeCheck className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
                <p className="text-xs text-gray-400 mt-1 ml-1">Must match exactly with your Aadhaar card</p>
              </div>

              {/* PAN Number */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  PAN Card Number
                  <span className="ml-2 text-xs font-normal text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-full">KYC Required</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="panNumber"
                    required
                    maxLength={10}
                    value={formData.panNumber}
                    onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all font-mono tracking-widest uppercase"
                    placeholder="ABCDE1234F"
                  />
                  <CreditCard className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
                <p className="text-xs text-gray-400 mt-1 ml-1">Format: 5 letters + 4 digits + 1 letter (e.g. ABCDE1234F)</p>
              </div>

              {/* Identity Photos Upload */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Aadhaar Card Photo
                    <span className="ml-2 text-xs font-normal text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-full">Required</span>
                  </label>
                  <div className="relative group border-2 border-dashed border-gray-200 hover:border-secondary-500 rounded-2xl p-4 flex flex-col items-center justify-center bg-gray-50 hover:bg-white transition-all cursor-pointer overflow-hidden min-h-[140px]">
                    {aadhaarPhoto ? (
                      <div className="relative w-full h-full flex flex-col items-center justify-center">
                        <img src={aadhaarPhoto} alt="Aadhaar Card Preview" className="max-h-[100px] object-contain rounded-lg shadow-sm mb-2" />
                        <span className="text-xs font-bold text-green-600 flex items-center gap-1">✓ Uploaded successfully</span>
                      </div>
                    ) : (
                      <>
                        <FileText className="w-8 h-8 text-gray-400 group-hover:text-secondary-600 transition-colors mb-2" />
                        <span className="text-xs font-bold text-gray-500 group-hover:text-secondary-600">Upload Aadhaar Photo</span>
                        <span className="text-[10px] text-gray-400 mt-1">PNG, JPG up to 5MB</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      required={!aadhaarPhoto}
                      onChange={(e) => handleFileChange(e, setAadhaarPhoto)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    PAN Card Photo
                    <span className="ml-2 text-xs font-normal text-secondary-600 bg-secondary-50 px-2 py-0.5 rounded-full">Required</span>
                  </label>
                  <div className="relative group border-2 border-dashed border-gray-200 hover:border-secondary-500 rounded-2xl p-4 flex flex-col items-center justify-center bg-gray-50 hover:bg-white transition-all cursor-pointer overflow-hidden min-h-[140px]">
                    {panPhoto ? (
                      <div className="relative w-full h-full flex flex-col items-center justify-center">
                        <img src={panPhoto} alt="PAN Card Preview" className="max-h-[100px] object-contain rounded-lg shadow-sm mb-2" />
                        <span className="text-xs font-bold text-green-600 flex items-center gap-1">✓ Uploaded successfully</span>
                      </div>
                    ) : (
                      <>
                        <FileText className="w-8 h-8 text-gray-400 group-hover:text-secondary-600 transition-colors mb-2" />
                        <span className="text-xs font-bold text-gray-500 group-hover:text-secondary-600">Upload PAN Photo</span>
                        <span className="text-[10px] text-gray-400 mt-1">PNG, JPG up to 5MB</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      required={!panPhoto}
                      onChange={(e) => handleFileChange(e, setPanPhoto)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Phone Number</label>
                <div className="relative">
                  <input
                    type="tel"
                    name="phone"
                    required
                    maxLength={10}
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                    placeholder="9876543210"
                  />
                  <Phone className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                    placeholder="you@example.com"
                  />
                  <Mail className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100 pt-2">
                <h2 className="text-xl font-display font-bold text-gray-900 flex items-center gap-2 mb-4">
                  <Briefcase className="w-5 h-5 text-secondary-600" /> Work Details
                </h2>

                {/* Profession */}
                <div className="mb-5">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Your Profession</label>
                  <div className="relative">
                    <select
                      name="profession"
                      value={formData.profession}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 outline-none transition-all appearance-none cursor-pointer"
                    >
                      {PROFESSIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <Briefcase className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                  </div>
                </div>

                {/* Hourly Rate */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Expected Hourly Rate (₹)</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="hourlyRate"
                      min="100"
                      required
                      value={formData.hourlyRate}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                      placeholder="400"
                    />
                    <IndianRupee className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                  </div>
                  <p className="text-xs text-gray-400 mt-1 ml-1">Minimum ₹100/hr. Platform commission of 10–20% applies.</p>
                </div>
              </div>

              {/* Password */}
              <div className="border-t border-gray-100 pt-2">
                <h2 className="text-xl font-display font-bold text-gray-900 flex items-center gap-2 mb-4">
                  <Lock className="w-5 h-5 text-secondary-600" /> Create Password
                </h2>

                <div className="mb-5">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full pl-12 pr-12 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                      placeholder="Min. 8 chars (A-Z, a-z, 0-9, @$!%*?&)"
                    />
                    <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="w-full pl-12 pr-12 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-secondary-500 focus:border-transparent outline-none transition-all"
                      placeholder="Re-enter your password"
                    />
                    <Lock className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-4 text-gray-400 hover:text-gray-600">
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Error */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm font-medium"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                className="w-full py-4 bg-secondary-600 hover:bg-secondary-700 text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-secondary-600/30 active:scale-[0.98]"
              >
                Next: Review Terms <ArrowRight className="w-5 h-5" />
              </button>

              <p className="text-center text-gray-500 text-sm">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-secondary-600 hover:text-secondary-700">Sign In</Link>
              </p>
            </form>
          )}

          {/* ── STEP 2: Terms & Conditions ── */}
          {step === 2 && (
            <form onSubmit={handleRegister} className="p-8 md:p-12">
              <div className="mb-6">
                <h2 className="text-xl font-display font-bold text-gray-900 flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-secondary-600" /> Worker Terms &amp; Conditions
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Please read all conditions carefully. You must accept them to complete registration.
                </p>
              </div>

              {/* Summary banner */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 font-medium">
                  By registering, you agree to be financially responsible for lost, damaged, or incomplete orders.
                  QuickFix may deduct penalties from your earnings. Please read all terms carefully.
                </p>
              </div>

              {/* Terms list */}
              <div className="space-y-4 mb-8 max-h-[420px] overflow-y-auto pr-2 scrollbar-thin">
                {TERMS.map((term, i) => (
                  <div key={i} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl leading-none mt-0.5">{term.icon}</span>
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm mb-1">{i + 1}. {term.title}</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">{term.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Acceptance checkbox */}
              <label className={`flex items-start gap-4 p-5 rounded-2xl border-2 cursor-pointer transition-all mb-6 ${
                termsAccepted
                  ? 'border-secondary-500 bg-secondary-50'
                  : 'border-gray-200 bg-white hover:border-secondary-300'
              }`}>
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    id="termsCheckbox"
                    checked={termsAccepted}
                    onChange={(e) => { setTermsAccepted(e.target.checked); setError(''); }}
                    className="sr-only"
                  />
                  <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                    termsAccepted ? 'bg-secondary-600 border-secondary-600' : 'border-gray-300 bg-white'
                  }`}>
                    {termsAccepted && <CheckCircle2 className="w-4 h-4 text-white" strokeWidth={3} />}
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-800 leading-relaxed">
                  I have read and understood all the Terms &amp; Conditions above. I agree to be financially liable for
                  any lost, damaged, or incomplete orders assigned to me. I accept all platform policies including
                  commission deductions, refund policies, and conduct rules.
                </span>
              </label>

              {/* Error */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm font-medium mb-4"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); }}
                  className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl font-bold text-base transition-all active:scale-[0.98]"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading || !termsAccepted}
                  className="flex-[2] py-4 bg-secondary-600 hover:bg-secondary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-secondary-600/30 active:scale-[0.98]"
                >
                  {loading ? (
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                  ) : (
                    <><ShieldCheck className="w-5 h-5" /> Complete Registration</>
                  )}
                </button>
              </div>

              <p className="text-center text-gray-500 text-sm mt-6">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-secondary-600 hover:text-secondary-700">Sign In</Link>
              </p>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default WorkerRegisterPage;
