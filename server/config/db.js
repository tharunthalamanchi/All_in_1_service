const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Auto-seed a default admin user if none exists in the database
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('AdminPassword123!', salt);

      await User.create({
        name: 'QuickFix Admin Manager',
        email: 'admin@quickfix.com',
        phone: '9999999999',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('--------------------------------------------------');
      console.log('[QuickFix Database Seeding]');
      console.log('Default Admin Account Created Live!');
      console.log('Email: admin@quickfix.com');
      console.log('Password: AdminPassword123!');
      console.log('--------------------------------------------------');
    }
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
