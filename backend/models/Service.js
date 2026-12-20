const mongoose = require('mongoose');

const SERVICE_CATEGORIES = [
  'Physiotherapy',
  'Yoga and Meditation',
  'Nutrition Consultation',
  'General Wellness',
  'Mental Wellness Support',
  'Senior Fitness',
];

const SESSION_MODES = ['HOME', 'CENTER', 'ONLINE'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [120, 'Service name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    benefits: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      enum: {
        values: SERVICE_CATEGORIES,
        message: 'Invalid service category',
      },
    },
    availableModes: {
      type: [String],
      enum: {
        values: SESSION_MODES,
        message: 'Invalid session mode',
      },
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one session mode must be enabled',
      },
      default: ['ONLINE'],
    },
    image: {
      type: String,
      trim: true,
      default:
        'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80',
    },
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [0, 'Price cannot be negative'],
    },
    duration: {
      type: Number,
      required: [true, 'Service duration (in minutes) is required'],
      min: [10, 'Duration must be at least 10 minutes'],
      max: [300, 'Duration cannot exceed 300 minutes'],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ category: 1, isActive: 1 });
serviceSchema.index({ availableModes: 1, isActive: 1 });
serviceSchema.index({ name: 'text', description: 'text' });

module.exports = {
  Service: mongoose.model('Service', serviceSchema),
  SERVICE_CATEGORIES,
  SESSION_MODES,
};