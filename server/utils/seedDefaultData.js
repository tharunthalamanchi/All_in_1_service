const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Worker = require('../models/Worker');
const DeliveryBoy = require('../models/DeliveryBoy');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const FoodOrder = require('../models/FoodOrder');
const Coupon = require('../models/Coupon');

const seedDefaultData = async () => {
  try {
    const [hasCustomer, hasAdmin, hasDriver, restaurantCount, hasQuick50, hasSave20] = await Promise.all([
      User.exists({ email: 'customer@quickfix.com' }),
      User.exists({ email: 'admin@quickfix.com' }),
      User.exists({ email: 'driver@quickfix.com' }),
      Restaurant.countDocuments(),
      Coupon.exists({ code: 'QUICK50' }),
      Coupon.exists({ code: 'SAVE20' })
    ]);

    if (hasCustomer && hasAdmin && hasDriver && restaurantCount > 0 && hasQuick50 && hasSave20) {
      return;
    }

    console.log('Seeding QuickFix initial database data...');
    const passwordHash = await bcrypt.hash('QuickFix@123', 10);

    let customer = await User.findOne({ email: 'customer@quickfix.com' });
    if (!customer) {
      customer = await User.create({
        name: 'Aarav Sharma',
        email: 'customer@quickfix.com',
        phone: '9876543210',
        password: passwordHash,
        role: 'user',
        isVerified: true,
        addresses: [
          {
            label: 'Home',
            street: '42 MG Road, Indiranagar',
            city: 'Bengaluru',
            lat: 12.9716,
            lng: 77.5946
          }
        ]
      });
    }

    const adminExists = await User.findOne({ email: 'admin@quickfix.com' });
    if (!adminExists) {
      await User.create({
        name: 'QuickFix Admin',
        email: 'admin@quickfix.com',
        phone: '9999999999',
        password: passwordHash,
        role: 'admin',
        isVerified: true
      });
    }

    const driverExists = await User.findOne({ email: 'driver@quickfix.com' });
    if (!driverExists) {
      const driverUser = await User.create({
        name: 'Ramesh Delivery',
        email: 'driver@quickfix.com',
        phone: '9111222333',
        password: passwordHash,
        role: 'delivery',
        isVerified: true
      });
      await DeliveryBoy.create({
        user: driverUser._id,
        vehicle: 'Bike',
        licenseNumber: 'KA01AB1234',
        isOnline: false,
        isAvailable: true
      });
    }

    const workerCount = await Worker.countDocuments();
    if (workerCount === 0) {
      const sampleWorkers = [
        {
          name: 'Raj Kumar',
          email: 'raj.plumber@quickfix.com',
          phone: '9811111111',
          aadhaarName: 'Raj Kumar Verma',
          panNumber: 'ABCDE1234F',
          profession: 'Plumber',
          hourlyRate: 400,
          rating: 4.8,
          numReviews: 24,
          completedJobs: 32,
          city: 'Bengaluru',
          bio: 'Expert in pipe leaks, bathroom fittings, and emergency plumbing repairs.',
          skills: ['Pipe Repair', 'Tap Installation', 'Leak Detection']
        },
        {
          name: 'Anita Sharma',
          email: 'anita.electric@quickfix.com',
          phone: '9822222222',
          aadhaarName: 'Anita Sharma',
          panNumber: 'FGHIJ5678K',
          profession: 'Electrician',
          hourlyRate: 450,
          rating: 4.9,
          numReviews: 42,
          completedJobs: 51,
          city: 'Bengaluru',
          bio: 'Certified household & commercial electrician for wiring, MCBs, and appliance setup.',
          skills: ['Circuit Wiring', 'MCB Repair', 'Smart Switches']
        },
        {
          name: 'Vikram Singh',
          email: 'vikram.carpenter@quickfix.com',
          phone: '9833333333',
          aadhaarName: 'Vikram Singh',
          panNumber: 'LMNOP9012Q',
          profession: 'Carpenter',
          hourlyRate: 380,
          rating: 4.7,
          numReviews: 18,
          completedJobs: 21,
          city: 'Mumbai',
          bio: 'Custom furniture repair, door hinges, cabinet fitting, and woodwork.',
          skills: ['Furniture Assembly', 'Door Lock Fix', 'Wood Polish']
        },
        {
          name: 'Suresh Patel',
          email: 'suresh.ac@quickfix.com',
          phone: '9844444444',
          aadhaarName: 'Suresh Patel',
          panNumber: 'QRSTU3456V',
          profession: 'AC Technician',
          hourlyRate: 550,
          rating: 4.9,
          numReviews: 31,
          completedJobs: 40,
          city: 'Delhi',
          bio: 'Split & window AC servicing, gas refilling, and PCB diagnostics.',
          skills: ['AC Gas Refill', 'Deep Cleaning', 'PCB Repair']
        }
      ];

      for (const w of sampleWorkers) {
        let wUser = await User.findOne({ email: w.email });
        if (!wUser) {
          wUser = await User.create({
            name: w.name,
            email: w.email,
            phone: w.phone,
            password: passwordHash,
            role: 'worker',
            isVerified: true
          });
        }
        await Worker.create({
          user: wUser._id,
          aadhaarName: w.aadhaarName,
          panNumber: w.panNumber,
          profession: w.profession,
          bio: w.bio,
          skills: w.skills,
          hourlyRate: w.hourlyRate,
          rating: w.rating,
          numReviews: w.numReviews,
          completedJobs: w.completedJobs,
          location: { lat: 12.9716, lng: 77.5946, city: w.city },
          termsAccepted: true,
          termsAcceptedAt: new Date(),
          isVerified: true,
          isOnline: true
        });
      }
    }

    if (restaurantCount === 0) {
      const spicyDelight = await Restaurant.create({
        name: 'Spicy Delight',
        description: 'Authentic North Indian & Indo-Chinese kitchen',
        cuisines: ['Indian', 'Chinese'],
        images: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=500&q=80'],
        address: { street: '100 Feet Road, Indiranagar', city: 'Bengaluru' },
        location: { lat: 12.9784, lng: 77.6408 },
        rating: 4.6,
        numReviews: 120,
        isVeg: false,
        isOpen: true,
        avgDeliveryTime: 25
      });

      const greenBowl = await Restaurant.create({
        name: 'Green Bowl',
        description: 'Fresh pure-veg bowls, salads, and cold-pressed juices',
        cuisines: ['Healthy', 'Salads'],
        images: ['https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80'],
        address: { street: 'Church Street', city: 'Bengaluru' },
        location: { lat: 12.9752, lng: 77.6045 },
        rating: 4.8,
        numReviews: 85,
        isVeg: true,
        isOpen: true,
        avgDeliveryTime: 15
      });

      const burgerJoint = await Restaurant.create({
        name: 'Urban Burger Co.',
        description: 'Hand-crafted gourmet burgers & crispy fries',
        cuisines: ['American', 'Fast Food'],
        images: ['https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80'],
        address: { street: 'Koramangala 4th Block', city: 'Bengaluru' },
        location: { lat: 12.9352, lng: 77.6245 },
        rating: 4.4,
        numReviews: 64,
        isVeg: false,
        isOpen: true,
        avgDeliveryTime: 18
      });

      const paneerTikka = await FoodItem.create({
        restaurant: spicyDelight._id,
        name: 'Paneer Tikka',
        description: 'Char-grilled cottage cheese marinated in yogurt and spices',
        price: 250,
        category: 'Starters',
        isVeg: true
      });

      await FoodItem.create([
        {
          restaurant: spicyDelight._id,
          name: 'Chicken Biryani',
          description: 'Aromatic basmati rice layered with spiced tender chicken',
          price: 350,
          category: 'Main Course',
          isVeg: false
        },
        {
          restaurant: spicyDelight._id,
          name: 'Dal Makhani',
          description: 'Slow-cooked creamy black lentils with butter',
          price: 220,
          category: 'Main Course',
          isVeg: true
        },
        {
          restaurant: greenBowl._id,
          name: 'Quinoa Avocado Bowl',
          description: 'Organic quinoa, hass avocado, roasted chickpeas & tahini',
          price: 290,
          category: 'Bowls',
          isVeg: true
        },
        {
          restaurant: greenBowl._id,
          name: 'Mediterranean Greek Salad',
          description: 'Crisp greens, olives, feta cheese & herb vinaigrette',
          price: 240,
          category: 'Salads',
          isVeg: true
        },
        {
          restaurant: burgerJoint._id,
          name: 'Crispy Paneer Smash Burger',
          description: 'Spiced paneer patty with melted cheddar & chipotle mayo',
          price: 210,
          category: 'Burgers',
          isVeg: true
        },
        {
          restaurant: burgerJoint._id,
          name: 'Classic Double Smash Burger',
          description: 'Juicy double patty with caramelized onions & house sauce',
          price: 320,
          category: 'Burgers',
          isVeg: false
        }
      ]);

      const orderCount = await FoodOrder.countDocuments();
      if (orderCount === 0 && customer) {
        await FoodOrder.create({
          user: customer._id,
          restaurant: spicyDelight._id,
          items: [{ foodItem: paneerTikka._id, qty: 2, price: 250 }],
          deliveryAddress: {
            street: '42 MG Road, Indiranagar',
            city: 'Bengaluru',
            lat: 12.9716,
            lng: 77.5946
          },
          status: 'Placed',
          statusHistory: [{ status: 'Placed' }],
          subtotal: 500,
          deliveryFee: 50,
          tax: 25,
          totalAmount: 575,
          paymentMethod: 'Online',
          paymentStatus: 'Paid',
          otp: '1234'
        });
      }
    }

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const defaultCoupons = [
      {
        code: 'QUICK50',
        type: 'flat',
        value: 50,
        minOrder: 200,
        applicableTo: 'both',
        expiresAt: nextYear
      },
      {
        code: 'SAVE20',
        type: 'percent',
        value: 20,
        minOrder: 300,
        applicableTo: 'food',
        expiresAt: nextYear
      }
    ];
    for (const c of defaultCoupons) {
      await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true });
    }

    console.log('QuickFix initial database seeding complete.');
  } catch (err) {
    console.error('Seeding error:', err.message);
  }
};

module.exports = seedDefaultData;
