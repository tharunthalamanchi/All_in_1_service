import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white pt-16 pb-8 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 border-b border-gray-800 pb-12">
        <div className="col-span-1 md:col-span-2">
          <h2 className="font-display font-bold text-3xl tracking-tight mb-4">Quick<span className="text-primary-500">Fix</span></h2>
          <p className="text-gray-400 max-w-sm mb-6 leading-relaxed">
            One platform for everything you need. From fixing a leaky pipe to delivering your favorite meal in 10 minutes.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-lg mb-4">Services</h4>
          <ul className="space-y-3 text-gray-400 font-medium">
            <li><Link to="/services" className="hover:text-primary-400 transition-colors">Home Repairs</Link></li>
            <li><Link to="/services" className="hover:text-primary-400 transition-colors">Cleaning</Link></li>
            <li><Link to="/food" className="hover:text-primary-400 transition-colors">Food Delivery</Link></li>
            <li><Link to="/services" className="hover:text-primary-400 transition-colors">Grocery Run</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-lg mb-4">Company</h4>
          <ul className="space-y-3 text-gray-400 font-medium">
            <li><Link to="/how-it-works" className="hover:text-primary-400 transition-colors">About Us</Link></li>
            <li><Link to="/worker-register" className="hover:text-primary-400 transition-colors">Become a Worker</Link></li>
            <li><Link to="/register" className="hover:text-primary-400 transition-colors">Partner Restaurant</Link></li>
            <li><Link to="/how-it-works" className="hover:text-primary-400 transition-colors">Contact</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-8 text-center text-gray-500 text-sm font-bold">
        &copy; {new Date().getFullYear()} QuickFix Inc. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
