const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Material name is required'],
      trim: true,
    },
    unit: {
      type: String,
      required: [true, 'Material unit is required'],
      trim: true,
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    minThreshold: {
      type: Number,
      required: true,
      min: [0, 'Minimum threshold cannot be negative'],
      default: 0,
    },
  },
  { _id: true }
);

const siteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Site name is required'],
    trim: true,
  },
  location: {
    type: String,
    required: [true, 'Site location is required'],
    trim: true,
  },
  coordinates: {
    lat: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: -90,
      max: 90,
    },
    lng: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: -180,
      max: 180,
    },
  },
  geofenceRadiusMeters: {
    type: Number,
    default: 500,
    min: [1, 'Geofence radius must be at least 1 meter'],
  },
  status: {
    type: String,
    enum: ['active', 'delayed', 'completed'],
    default: 'active',
  },
  overallProgress: {
    type: Number,
    min: [0, 'Progress cannot be below 0'],
    max: [100, 'Progress cannot exceed 100'],
    default: 0,
  },
  engineers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  workers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  materials: [materialSchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Site', siteSchema);
