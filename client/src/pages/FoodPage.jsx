import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Star, Clock, Bike, Leaf, Loader } from 'lucide-react';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500&q=80';

const FoodPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchRestaurants = async () => {
      try {
        const res = await axios.get('/api/restaurants');
        if (!cancelled) {
          setRestaurants(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Error fetching restaurants:', err);
        if (!cancelled) {
          setError('Unable to load restaurants right now. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchRestaurants();
    return () => { cancelled = true; };
  }, []);

  const filteredRestaurants = vegOnly ? restaurants.filter(r => r.isVeg) : restaurants;

  return (
    <div className="pt-24 pb-20 px-6 max-w-7xl mx-auto bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-display font-extrabold mb-3">Food Delivery in <span className="text-primary-600">10 Minutes</span></h1>
          <p className="text-gray-600 text-lg">Top restaurants, delivered at lightning speed.</p>
        </div>

        <div className="mt-6 md:mt-0">
          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-bold transition-colors cursor-pointer ${vegOnly ? 'bg-green-100 text-green-700 border-2 border-green-500' : 'bg-white text-gray-600 border-2 border-gray-200'}`}
          >
            <Leaf className={`w-5 h-5 ${vegOnly ? 'text-green-600' : 'text-gray-400'}`} />
            Veg Only
          </button>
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
          <p className="font-semibold text-gray-500">Loading restaurants near you...</p>
        </div>
      ) : filteredRestaurants.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-gray-100 text-center text-gray-500 shadow-sm">
          <p className="font-bold text-lg text-gray-800 mb-1">No restaurants available</p>
          <p className="text-sm">{vegOnly ? 'Try turning off the Veg Only filter.' : 'Check back shortly for open kitchens.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredRestaurants.map((restaurant, idx) => {
            const coverImage = restaurant.images?.[0] || restaurant.image || FALLBACK_IMAGE;
            const cuisinesText = Array.isArray(restaurant.cuisines) ? restaurant.cuisines.join(', ') : '';

            return (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={restaurant._id}
                className={`bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-lg hover:shadow-xl transition-all group ${!restaurant.isOpen ? 'opacity-60 grayscale' : ''}`}
              >
                <div className="relative h-48 overflow-hidden">
                  <img src={coverImage} alt={restaurant.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  {!restaurant.isOpen && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="bg-red-500 text-white px-4 py-2 rounded-full font-bold">Currently Closed</span>
                    </div>
                  )}
                  {restaurant.avgDeliveryTime <= 20 && restaurant.isOpen && (
                    <div className="absolute top-4 left-4 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-md">
                      <Bike className="w-3 h-3" /> Fastest Delivery
                    </div>
                  )}
                </div>

                <div className="p-6">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold">{restaurant.name}</h3>
                    <div className="flex items-center gap-1 bg-green-50 text-green-700 px-2 py-1 rounded-lg font-bold text-sm">
                      <Star className="w-4 h-4 fill-current" /> {restaurant.rating || 4.5}
                    </div>
                  </div>

                  <p className="text-gray-500 mb-4">{cuisinesText || 'Multi-cuisine'}</p>

                  <div className="flex items-center justify-between text-gray-700 text-sm font-medium border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-1"><Clock className="w-4 h-4 text-gray-400" /> {restaurant.avgDeliveryTime || 30} mins</div>
                    {restaurant.isVeg && <div className="flex items-center gap-1 text-green-600"><Leaf className="w-4 h-4" /> Pure Veg</div>}
                  </div>

                  {restaurant.isOpen && (
                    <Link to={`/food/${restaurant._id}`} className="block w-full text-center mt-6 py-3 bg-gray-50 hover:bg-primary-50 text-primary-600 font-bold rounded-xl transition-colors">
                      View Menu
                    </Link>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FoodPage;
