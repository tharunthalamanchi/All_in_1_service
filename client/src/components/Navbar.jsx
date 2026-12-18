import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import { logout } from '../redux/authSlice';
import { Wrench, LogOut, LayoutDashboard } from 'lucide-react';

const Navbar = () => {
  const { user, refreshToken } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await axios.post('/api/auth/logout', { refreshToken });
      }
    } catch {
      // Clear local session regardless of server logout response
    }
    dispatch(logout());
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/login';
    if (user.role === 'worker') return '/worker';
    if (user.role === 'delivery') return '/delivery';
    if (user.role === 'admin') return '/admin';
    return '/account';
  };

  const getInitials = () => {
    if (!user || !user.name) return 'U';
    return user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <nav className="fixed w-full z-50 glass-panel border-b border-gray-100 px-6 py-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
            <Wrench className="text-white w-6 h-6" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight text-gray-900">Quick<span className="text-primary-600">Fix</span></span>
        </Link>

        <div className="hidden md:flex gap-8 items-center font-medium text-gray-600">
          <Link to="/services" className="hover:text-primary-600 transition-colors">Home Services</Link>
          <Link to="/food" className="hover:text-primary-600 transition-colors">Food Delivery</Link>
          <Link to="/how-it-works" className="hover:text-primary-600 transition-colors">How it Works</Link>
        </div>

        <div className="flex gap-4 items-center">
          {user ? (
            <div className="flex items-center gap-4">
              <Link to={getDashboardLink()} className="flex items-center gap-2 font-semibold text-gray-700 hover:text-primary-600 transition-colors">
                <LayoutDashboard className="w-5 h-5" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>

              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 py-1.5 pl-2 pr-3 rounded-full shadow-sm">
                <div className="w-8 h-8 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold text-sm">
                  {getInitials()}
                </div>
                <span className="text-sm font-semibold text-gray-700 max-w-[100px] truncate hidden sm:inline">{user.name}</span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 font-semibold text-red-600 hover:text-red-700 transition-colors border border-red-200/50 hover:bg-red-50/50 px-3.5 py-1.5 rounded-full text-sm active:scale-95 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="hidden md:block font-semibold text-gray-700 hover:text-primary-600 transition-colors">
                Login
              </Link>
              <Link to="/register" className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-full font-semibold transition-all shadow-md shadow-gray-900/20 active:scale-95">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
