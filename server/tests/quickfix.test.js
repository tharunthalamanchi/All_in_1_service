const path = require('path');
const fs = require('fs');
const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.JWT_REFRESH_SECRET = 'test_jwt_refresh_secret';

const app = require('../app');
const User = require('../models/User');
const Worker = require('../models/Worker');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Coupon = require('../models/Coupon');
const { calculateCouponDiscount, calculateOrderTotals } = require('../utils/pricing');

let mongoServer;
let dbDir;

beforeAll(async () => {
  dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quickfix-jest-'));
  mongoServer = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
    instance: { dbName: 'quickfix_test', dbPath: dbDir, storageEngine: 'wiredTiger' }
  });
  await mongoose.connect(mongoServer.getUri(), { dbName: 'quickfix_test' });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
  if (dbDir && fs.existsSync(dbDir)) {
    fs.rmSync(dbDir, { recursive: true, force: true });
  }
});

describe('Pricing & Coupon Unit Calculations', () => {
  test('calculates flat and percent coupon discounts and enforces minOrder', () => {
    const future = new Date(Date.now() + 86400000);
    const flatCoupon = { type: 'flat', value: 50, minOrder: 200, expiresAt: future, usageLimit: null, usedCount: 0 };
    const percentCoupon = { type: 'percent', value: 20, minOrder: 300, expiresAt: future, usageLimit: 5, usedCount: 1 };

    expect(calculateCouponDiscount(flatCoupon, 500)).toBe(50);
    expect(calculateCouponDiscount(percentCoupon, 450)).toBe(90);
    expect(() => calculateCouponDiscount(flatCoupon, 150)).toThrow(/Minimum order/);
  });

  test('computes order subtotal, discount, delivery fee, 5% tax, and totalAmount', () => {
    const totals = calculateOrderTotals({ subtotal: 500, discount: 50 });
    expect(totals).toEqual({
      subtotal: 500,
      discount: 50,
      deliveryFee: 50,
      tax: 22.5,
      totalAmount: 522.5
    });
  });
});

describe('Auth API (Register, Login, Profile)', () => {
  test('registers a customer, rejects duplicate email, and blocks weak passwords', async () => {
    const weakRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'weak@test.com', phone: '9000000001', password: 'weak' });
    expect(weakRes.status).toBe(400);

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Customer',
        email: 'alice@test.com',
        phone: '9000000002',
        password: 'Password@123',
        address: '100 Main St'
      });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('alice@test.com');
    expect(res.body.role).toBe('user');
    expect(res.body.accessToken).toBeTruthy();

    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice 2', email: 'alice@test.com', phone: '9000000003', password: 'Password@123' });
    expect(dupRes.status).toBe(400);
  });

  test('logs in registered user and protects /api/auth/profile', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob User', email: 'bob@test.com', phone: '9000000004', password: 'Password@123' });

    const unauthRes = await request(app).get('/api/auth/profile');
    expect(unauthRes.status).toBe(401);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@test.com', password: 'Password@123' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.accessToken).toBeTruthy();

    const profileRes = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`);

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.email).toBe('bob@test.com');
  });
});

describe('Coupon & Food Order Total API', () => {
  test('validates coupons via /api/payment/validate-coupon', async () => {
    const nextWeek = new Date(Date.now() + 7 * 86400000);
    await Coupon.create({
      code: 'SAVE20',
      type: 'percent',
      value: 20,
      minOrder: 300,
      applicableTo: 'food',
      expiresAt: nextWeek
    });

    const okRes = await request(app)
      .post('/api/payment/validate-coupon')
      .send({ code: 'save20', subtotal: 500, applicableTo: 'food' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.discount).toBe(100);

    const lowRes = await request(app)
      .post('/api/payment/validate-coupon')
      .send({ code: 'SAVE20', subtotal: 100, applicableTo: 'food' });
    expect(lowRes.status).toBe(400);
  });

  test('places food order using authoritative DB prices, coupon discount, and tax', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Foodie', email: 'foodie@test.com', phone: '9000000005', password: 'Password@123' });
    const token = regRes.body.accessToken;

    const restaurant = await Restaurant.create({
      name: 'Test Kitchen',
      cuisines: ['Indian'],
      address: { street: 'MG Road', city: 'Bengaluru' },
      location: { lat: 12.97, lng: 77.59 },
      isOpen: true
    });
    const dish = await FoodItem.create({
      restaurant: restaurant._id,
      name: 'Paneer Bowl',
      price: 250,
      isVeg: true
    });
    await Coupon.create({
      code: 'QUICK50',
      type: 'flat',
      value: 50,
      minOrder: 200,
      applicableTo: 'both',
      expiresAt: new Date(Date.now() + 86400000)
    });

    // Attempt to pass a tampered client price of 1; server must use DB price (250 * 2 = 500)
    const orderRes = await request(app)
      .post('/api/orders/food')
      .set('Authorization', `Bearer ${token}`)
      .send({
        restaurantId: restaurant._id,
        items: [{ foodItem: dish._id, qty: 2, price: 1 }],
        couponCode: 'QUICK50',
        deliveryAddress: { street: '42 Indiranagar', city: 'Bengaluru', lat: 12.97, lng: 77.59 },
        paymentMethod: 'Online'
      });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.subtotal).toBe(500);
    expect(orderRes.body.deliveryFee).toBe(50);
    expect(orderRes.body.tax).toBe(22.5);
    expect(orderRes.body.totalAmount).toBe(522.5);
    expect(orderRes.body.paymentStatus).toBe('Paid');
  });

  test('creates a service booking and enforces one booking per worker per day', async () => {
    const custRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Booker', email: 'booker@test.com', phone: '9000000006', password: 'Password@123' });
    const workerUser = await User.create({
      name: 'Pro Plumber',
      email: 'plumber@test.com',
      phone: '9000000007',
      password: 'hashedpassword',
      role: 'worker'
    });
    const worker = await Worker.create({
      user: workerUser._id,
      aadhaarName: 'Pro Plumber',
      panNumber: 'ABCDE1234F',
      profession: 'Plumber',
      hourlyRate: 400,
      termsAccepted: true
    });

    const scheduledAt = new Date(Date.now() + 86400000).toISOString();
    const first = await request(app)
      .post('/api/bookings/service')
      .set('Authorization', `Bearer ${custRes.body.accessToken}`)
      .send({
        workerId: worker._id,
        serviceType: 'Plumber',
        description: 'Fix kitchen sink',
        scheduledAt,
        estimatedHours: 2,
        address: { street: '100 Main Rd', city: 'Bengaluru' }
      });

    expect(first.status).toBe(201);
    expect(first.body.totalAmount).toBe(800);
    expect(first.body.otp).toHaveLength(4);

    const duplicate = await request(app)
      .post('/api/bookings/service')
      .set('Authorization', `Bearer ${custRes.body.accessToken}`)
      .send({
        workerId: worker._id,
        serviceType: 'Plumber',
        description: 'Another fix same day',
        scheduledAt,
        estimatedHours: 1,
        address: { street: '100 Main Rd', city: 'Bengaluru' }
      });

    expect(duplicate.status).toBe(400);
  });
});
