const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`Database Connected: ${conn.connection.name} [status: ready]`);
  } catch (error) {
    console.error('Database Connection Error: Unable to connect to MongoDB.');
    if (process.env.NODE_ENV !== 'production') {
      console.error(error.message);
    }
    process.exit(1);
  }
};

module.exports = connectDB;