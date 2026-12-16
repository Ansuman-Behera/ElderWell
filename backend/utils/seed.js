const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');
const { Service } = require('../models/Service');
const Slot = require('../models/Slot');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const formatDateOffset = (daysFromToday) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10);
};

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    let admin = await User.findOne({ email: 'admin@elderwell.com' });
    if (!admin) {
      admin = await User.create({
        name: 'ElderWell Administrator',
        email: 'admin@elderwell.com',
        phone: '9876543210',
        password: 'Admin@123',
        role: 'ADMIN',
      });
      console.log('Admin created: admin@elderwell.com / Admin@123');
    }

    let demoUser = await User.findOne({ email: 'senior@elderwell.com' });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Ramesh Sharma',
        email: 'senior@elderwell.com',
        phone: '9123456789',
        password: 'Senior@123',
        role: 'USER',
      });
      console.log('Demo User created: senior@elderwell.com / Senior@123');
    }

    const serviceCount = await Service.countDocuments();
    if (serviceCount === 0) {
      const services = await Service.insertMany([
        {
          name: 'Gentle Joint & Mobility Physiotherapy',
          description:
            'Guided one-on-one physiotherapy session tailored for seniors recovering from stiffness, arthritis, or post-surgical joint discomfort. Focuses on pain relief, posture, and safe daily mobility.',
          benefits: [
            'Reduces knee, hip, and lower-back stiffness',
            'Improves walking balance and fall prevention',
            'Personalized low-impact exercise plan to practice at home',
          ],
          category: 'Physiotherapy',
          image:
            'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80',
          price: 799,
          duration: 45,
          isActive: true,
        },
        {
          name: 'Chair Yoga & Guided Pranayama',
          description:
            'A calming, senior-friendly yoga and breathing session designed to enhance lung capacity, flexibility, and peaceful sleep without straining knees or joints.',
          benefits: [
            'Supports healthy blood pressure and stress reduction',
            'Gentle stretching suitable for all mobility levels',
            'Guided pranayama breathing for better energy and rest',
          ],
          category: 'Yoga and Meditation',
          image:
            'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=900&q=80',
          price: 499,
          duration: 45,
          isActive: true,
        },
        {
          name: 'Senior Heart & Diabetes Nutrition Plan',
          description:
            'Comprehensive consultation with a geriatric nutritionist to build balanced, easy-to-digest meal plans supporting blood sugar, bone strength, and heart health.',
          benefits: [
            'Custom weekly meal chart adapted to dietary preferences',
            'Guidance on hydration, calcium, and vitamin B12/D intake',
            'Practical meal timing tips alongside daily medications',
          ],
          category: 'Nutrition Consultation',
          image:
            'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=900&q=80',
          price: 699,
          duration: 40,
          isActive: true,
        },
        {
          name: 'Comprehensive Senior Wellness Check-In',
          description:
            'Routine holistic wellness review covering blood pressure monitoring, mobility screening, sleep habits, and preventive health guidance for ongoing peace of mind.',
          benefits: [
            'Vitals check and wellness baseline tracking',
            'Clear summary report shareable with family members',
            'Preventive lifestyle recommendations for active aging',
          ],
          category: 'General Wellness',
          image:
            'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80',
          price: 899,
          duration: 50,
          isActive: true,
        },
        {
          name: 'Memory Care & Emotional Companionship',
          description:
            'Warm, supportive counseling and cognitive wellness session focused on emotional resilience, mindfulness, memory exercises, and positive social engagement.',
          benefits: [
            'Gentle cognitive stimulation and memory-strengthening games',
            'Safe space to address loneliness, anxiety, or life transitions',
            'Practical relaxation routines for daily calm',
          ],
          category: 'Mental Wellness Support',
          image:
            'https://images.unsplash.com/photo-1516307365426-bea591f05011?auto=format&fit=crop&w=900&q=80',
          price: 649,
          duration: 45,
          isActive: true,
        },
        {
          name: 'Balance, Strength & Active Aging Fitness',
          description:
            'Supervised light resistance and posture training crafted specifically for older adults to preserve muscle mass, stamina, and confidence in everyday movement.',
          benefits: [
            'Strengthens core and leg muscles safely',
            'Reduces risk of slips and improves coordination',
            'Boosts daily stamina and independence',
          ],
          category: 'Senior Fitness',
          image:
            'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80',
          price: 599,
          duration: 45,
          isActive: true,
        },
      ]);

      const slotsToCreate = [];
      const timeWindows = [
        { startTime: '09:00', endTime: '09:45' },
        { startTime: '11:00', endTime: '11:45' },
        { startTime: '16:00', endTime: '16:45' },
      ];

      for (const service of services) {
        for (let day = 1; day <= 7; day++) {
          for (const w of timeWindows) {
            slotsToCreate.push({
              service: service._id,
              date: formatDateOffset(day),
              startTime: w.startTime,
              endTime: w.endTime,
              capacity: 3,
              bookedCount: 0,
              isActive: true,
            });
          }
        }
      }

      await Slot.insertMany(slotsToCreate);
      console.log(`Seeded ${services.length} services and ${slotsToCreate.length} appointment slots.`);
    } else {
      console.log('Services already exist. Skipping service/slot seed.');
    }

    console.log('Database seeding completed.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exit(1);
  }
};

seedData();