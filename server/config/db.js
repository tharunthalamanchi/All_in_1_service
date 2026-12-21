const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const seedDefaultData = require('../utils/seedDefaultData');

let memoryServer = null;

const connectDB = async () => {
  const configuredUri = process.env.MONGO_URI;
  const allowFallback = process.env.ALLOW_MEMORY_DB_FALLBACK === 'true';

  if (configuredUri) {
    try {
      const conn = await mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 15000
      });
      console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
      if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
        await seedDefaultData();
      }
      return conn;
    } catch (error) {
      if (!allowFallback) {
        console.error(`MongoDB Atlas connection failed: ${error.message}`);
        process.exit(1);
      }
      console.warn(`Configured MONGO_URI unavailable (${error.message}). Trying local MongoDB...`);
    }
  }

  try {
    const conn = await mongoose.connect('mongodb://127.0.0.1:27017/quickfix', {
      serverSelectionTimeoutMS: 2000
    });
    console.log(`Local MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    await seedDefaultData();
    return conn;
  } catch (localError) {
    console.warn(`Local MongoDB unavailable (${localError.message}). Starting embedded MongoDB...`);
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    memoryServer = await MongoMemoryServer.create({
      binary: { version: '7.0.14' },
      instance: {
        dbName: 'quickfix',
        dbPath,
        storageEngine: 'wiredTiger'
      }
    });
    const memUri = memoryServer.getUri();
    const conn = await mongoose.connect(memUri, { dbName: 'quickfix' });
    console.log(`Embedded MongoDB Connected: ${memUri}quickfix`);
    await seedDefaultData();
    return conn;
  } catch (memError) {
    console.error(`Failed to connect to any MongoDB instance: ${memError.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
