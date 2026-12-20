const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { Service } = require('../models/Service');
const ServiceArea = require('../models/ServiceArea');
const Center = require('../models/Center');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MODE_BY_CATEGORY = {
  Physiotherapy: ['HOME', 'CENTER'],
  'General Wellness': ['HOME', 'CENTER'],
  'Senior Fitness': ['HOME', 'CENTER', 'ONLINE'],
  'Yoga and Meditation': ['ONLINE'],
  'Nutrition Consultation': ['ONLINE'],
  'Mental Wellness Support': ['ONLINE'],
};

const ODISHA_SERVICE_AREAS = [
  { pinCode: '751012', city: 'Bhubaneswar (Nayapalli)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
  { pinCode: '751007', city: 'Bhubaneswar (Saheed Nagar)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
  { pinCode: '751024', city: 'Bhubaneswar (Patia)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
  { pinCode: '751030', city: 'Bhubaneswar (Khandagiri)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
  { pinCode: '751002', city: 'Bhubaneswar (Old Town)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
  { pinCode: '753012', city: 'Cuttack (Badambadi)', state: 'Odisha', homeVisitAvailable: true, isActive: true },
];

const ODISHA_CENTERS = [
  {
    name: 'ElderWell Nayapalli Wellness Center',
    address: 'Plot 42, IRC Village, Nayapalli',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pinCode: '751012',
    phone: '0674-2551234',
    isActive: true,
  },
  {
    name: 'ElderWell Saheed Nagar Care Hub',
    address: 'Janpath Road, Saheed Nagar',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pinCode: '751007',
    phone: '0674-2545678',
    isActive: true,
  },
  {
    name: 'ElderWell Patia Active Aging Studio',
    address: 'KIIT Road, Patia',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pinCode: '751024',
    phone: '0674-2749012',
    isActive: true,
  },
];

const runMigration = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for Bhubaneswar/Odisha Hybrid setup...');

    const services = await Service.find();
    for (const svc of services) {
      svc.availableModes = MODE_BY_CATEGORY[svc.category] || ['ONLINE'];
      await svc.save();
    }
    console.log(`Updated availableModes on ${services.length} services.`);

    // Replace previous sample areas/centers cleanly with Bhubaneswar/Odisha data
    await ServiceArea.deleteMany({ pinCode: { $in: ['560001', '560038', '411001', '400050', '110001'] } });
    for (const area of ODISHA_SERVICE_AREAS) {
      await ServiceArea.findOneAndUpdate({ pinCode: area.pinCode }, area, { upsert: true, new: true });
    }
    console.log(`Seeded ${ODISHA_SERVICE_AREAS.length} Odisha ServiceArea PIN codes.`);

    await Center.deleteMany({ city: { $in: ['Bengaluru', 'Pune', 'Mumbai'] } });
    for (const c of ODISHA_CENTERS) {
      await Center.findOneAndUpdate({ name: c.name }, c, { upsert: true, new: true });
    }
    console.log(`Seeded ${ODISHA_CENTERS.length} Bhubaneswar Wellness Centers.`);

    await Booking.updateMany({ sessionMode: { $exists: false } }, { $set: { sessionMode: 'ONLINE' } });
    const removedLegacy = await Slot.deleteMany({ bookedCount: 0, sessionMode: { $exists: false } });
    console.log(`Preserved existing bookings; cleared ${removedLegacy.deletedCount} legacy unbooked slots.`);

    process.exit(0);
  } catch (err) {
    console.error('Hybrid migration error:', err.message);
    process.exit(1);
  }
};

runMigration();