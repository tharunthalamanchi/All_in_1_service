const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  cuisines: [{ type: String }],
  images: [{ type: String }],
  address: {
    street: String,
    city: String
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  isVeg: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: true },
  openingHours: { type: String, default: '10:00-22:00' },
  deliveryRadius: { type: Number, default: 5 }, // in km
  minOrderAmount: { type: Number, default: 0 },
  avgDeliveryTime: { type: Number, default: 30 } // in minutes
}, { timestamps: true });

module.exports = mongoose.model('Restaurant', restaurantSchema);
