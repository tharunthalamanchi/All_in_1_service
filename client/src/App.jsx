import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import WorkerProfile from './pages/WorkerProfile';
import BookingForm from './pages/BookingForm';
import UserDashboard from './pages/UserDashboard';
import WorkerDashboard from './pages/WorkerDashboard';
import FoodPage from './pages/FoodPage';
import RestaurantMenu from './pages/RestaurantMenu';
import CartCheckout from './pages/CartCheckout';
import DeliveryDashboard from './pages/DeliveryDashboard';
import TrackOrder from './pages/TrackOrder';
import AdminDashboard from './pages/AdminDashboard';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HowItWorksPage from './pages/HowItWorksPage';
import WorkerRegisterPage from './pages/WorkerRegisterPage';

function App() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-gray-50 text-gray-900">
      <Navbar />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/worker-register" element={<WorkerRegisterPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/services/:id" element={<WorkerProfile />} />
          <Route path="/book/:workerId" element={<BookingForm />} />
          <Route path="/account" element={<UserDashboard />} />
          <Route path="/worker" element={<WorkerDashboard />} />
          <Route path="/food" element={<FoodPage />} />
          <Route path="/food/:restaurantId" element={<RestaurantMenu />} />
          <Route path="/food/cart" element={<CartCheckout />} />
          <Route path="/food/track/:orderId" element={<TrackOrder />} />
          <Route path="/delivery" element={<DeliveryDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;

