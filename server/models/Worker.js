const mongoose = require('mongoose');

const workerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // KYC / Identity fields
  aadhaarName: { type: String, required: true, trim: true }, // Name as per Aadhaar card
  panNumber: { type: String, required: true, uppercase: true, trim: true }, // PAN card number
  termsAccepted: { type: Boolean, default: false, required: true }, // T&C acceptance
  termsAcceptedAt: { type: Date }, // Timestamp when T&C was accepted
  profession: {
    type: String,
    enum: ['Plumber', 'Electrician', 'Welder', 'Carpenter', 'Painter', 'Cleaner', 'AC Technician', 'Mason', 'Gardener'],
    required: true
  },
  bio: { type: String, default: '' },
  skills: [{ type: String }],
  experience: { type: Number, default: 0 },
  hourlyRate: { type: Number, required: true },
  peakHourlyRate: { type: Number },
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  availability: {
    isAvailable: { type: Boolean, default: true },
    workingHours: { type: String, default: '09:00-18:00' },
    daysOff: [{ type: String }] // e.g., ['Sunday']
  },
  location: {
    lat: { type: Number },
    lng: { type: Number },
    city: { type: String }
  },
  documents: [{
    type: { type: String }, // e.g., 'ID', 'Aadhaar'
    url: { type: String }
  }],
  completedJobs: { type: Number, default: 0 },
  earnings: { type: Number, default: 0 },
  isVerified: { type: Boolean, default: false },
  isOnline: { type: Boolean, default: false },
  aadhaarPhoto: { type: String, default: '' },
  panPhoto: { type: String, default: '' },
  updateHistory: [{
    field: { type: String },
    oldValue: { type: String },
    newValue: { type: String },
    updatedAt: { type: Date, default: Date.now }
  }],
}, { timestamps: true });

module.exports = mongoose.model('Worker', workerSchema);
