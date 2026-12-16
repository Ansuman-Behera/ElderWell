const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const setupPrivateAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD?.trim();
    const phone = process.env.ADMIN_PHONE?.trim() || '9876543210';

    if (!email || !password) {
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.');
    }

    await mongoose.connect(process.env.MONGO_URI);

    // Remove the old public demo admin if it exists
    await User.deleteOne({ email: 'admin@elderwell.com', role: 'ADMIN' });

    let admin = await User.findOne({ email });
    if (!admin) {
      admin = await User.create({
        name: 'ElderWell Administrator',
        email,
        phone,
        password,
        role: 'ADMIN',
        authProvider: 'local',
      });
      console.log(`Private Admin created for ${email}`);
    } else {
      admin.role = 'ADMIN';
      admin.password = password;
      admin.tokenVersion = (admin.tokenVersion || 0) + 1;
      await admin.save();
      console.log(`Private Admin updated for ${email}`);
    }

    process.exit(0);
  } catch (err) {
    console.error('Admin setup error:', err.message);
    process.exit(1);
  }
};

setupPrivateAdmin();