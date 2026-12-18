import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { ShoppingBag, Plus, Minus, ArrowRight, ArrowLeft, Loader } from 'lucide-react';

const RestaurantMenu = () => {
  const { restaurantId } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.restaurantId === restaurantId && parsed.cart) {
          return parsed.cart;
        }
      }
    } catch {
      // ignore corrupted cart storage
    }
    return {};
  });

  useEffect(() => {
    let cancelled = false;
    const fetchMenuData = async () => {
      try {
        const [restRes, menuRes] = await Promise.all([
          axios.get(`/api/restaurants/${restaurantId}`),
          axios.get(`/api/restaurants/${restaurantId}/menu`)
        ]);
        if (!cancelled) {
          setRestaurant(restRes.data);
          setMenu(Array.isArray(menuRes.data) ? menuRes.data : []);
        }
      } catch (err) {
        console.error('Error loading menu:', err);
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load restaurant menu.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchMenuData();
    return () => { cancelled = true; };
  }, [restaurantId]);

  const handleAdd = (id) => setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  const handleRemove = (id) => setCart(prev => {
    const updated = { ...prev };
    if (updated[id] > 1) updated[id] -= 1;
    else delete updated[id];
    return updated;
  });

  useEffect(() => {
    if (loading || menu.length === 0) return;
    const items = Object.keys(cart)
      .map(id => {
        const item = menu.find(m => m._id === id);
        if (!item) return null;
        return {
          foodItem: id,
          name: item.name,
          qty: cart[id],
          price: item.discountPrice || item.price
        };
      })
      .filter(Boolean);

    localStorage.setItem('cart', JSON.stringify({
      cart,
      restaurantId,
      items
    }));
  }, [cart, restaurantId, menu, loading]);

  const cartTotal = Object.keys(cart).reduce((total, id) => {
    const item = menu.find(m => m._id === id);
    if (!item) return total;
    return total + ((item.discountPrice || item.price) * cart[id]);
  }, 0);

  const cartItemCount = Object.values(cart).reduce((a, b) => a + b, 0);

  if (loading) {
    return (
      <div className="pt-32 pb-20 px-6 flex flex-col items-center justify-center text-gray-400">
        <Loader className="w-10 h-10 text-primary-500 animate-spin mb-4" />
        <p className="font-semibold text-gray-500">Loading menu...</p>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="pt-32 pb-20 px-6 max-w-lg mx-auto text-center">
        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Restaurant Not Found</h2>
          <p className="text-gray-500 mb-6">{error || 'Unable to load menu.'}</p>
          <Link to="/food" className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-bold">
            <ArrowLeft className="w-4 h-4" /> Back to Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Menu Area */}
      <div className="flex-grow">
        <Link to="/food" className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-500 hover:text-gray-900 mb-4">
          <ArrowLeft className="w-4 h-4" /> All Restaurants
        </Link>
        <h1 className="text-4xl font-display font-extrabold mb-2">{restaurant.name}</h1>
        <p className="text-gray-500 mb-8">{restaurant.description || restaurant.cuisines?.join(', ')}</p>

        {menu.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-gray-100 text-center text-gray-500">
            No dishes listed for this restaurant yet.
          </div>
        ) : (
          <div className="space-y-6">
            {menu.map((item, idx) => (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                key={item._id}
                className="bg-white p-6 rounded-3xl border border-gray-100 flex justify-between items-center shadow-sm hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${item.isVeg ? 'border-green-500' : 'border-red-500'}`}>
                      <div className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    </div>
                    <h3 className="text-xl font-bold">{item.name}</h3>
                  </div>
                  <p className="text-gray-500 text-sm mb-3">{item.description}</p>
                  <p className="font-bold text-lg text-gray-900">₹{item.discountPrice || item.price}</p>
                </div>

                <div>
                  {!cart[item._id] ? (
                    <button onClick={() => handleAdd(item._id)} className="px-6 py-2 bg-primary-50 text-primary-700 font-bold rounded-xl border border-primary-200 hover:bg-primary-100 transition-colors shadow-sm cursor-pointer">
                      ADD
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 bg-primary-50 px-2 py-1.5 rounded-xl border border-primary-200">
                      <button onClick={() => handleRemove(item._id)} className="p-1 rounded-md bg-white text-primary-600 shadow-sm cursor-pointer"><Minus className="w-4 h-4" /></button>
                      <span className="font-bold text-primary-700 w-4 text-center">{cart[item._id]}</span>
                      <button onClick={() => handleAdd(item._id)} className="p-1 rounded-md bg-white text-primary-600 shadow-sm cursor-pointer"><Plus className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Cart Sidebar */}
      <div className="w-full lg:w-96 shrink-0">
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xl shadow-gray-100/50 sticky top-28">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <ShoppingBag className="text-primary-600" /> Cart
          </h2>

          {cartItemCount === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Your cart is empty.</p>
            </div>
          ) : (
            <>
              <div className="space-y-4 mb-6 max-h-[40vh] overflow-y-auto pr-2">
                {Object.keys(cart).map(id => {
                  const item = menu.find(m => m._id === id);
                  if (!item) return null;
                  const unitPrice = item.discountPrice || item.price;
                  return (
                    <div key={id} className="flex justify-between items-center text-sm">
                      <div className="font-medium text-gray-700">{item.name} <span className="text-gray-400">x{cart[id]}</span></div>
                      <div className="font-bold">₹{unitPrice * cart[id]}</div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gray-100 pt-4 mb-6">
                <div className="flex justify-between font-bold text-xl">
                  <span>Subtotal</span>
                  <span>₹{cartTotal}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Extra charges may apply</p>
              </div>

              <Link to="/food/cart" className="w-full py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2">
                Checkout <ArrowRight className="w-5 h-5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantMenu;
