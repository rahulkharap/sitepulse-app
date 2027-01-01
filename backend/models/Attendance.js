const mongoose = require('mongoose');

const locationLogSchema = new mongoose.Schema(
  {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    distanceMeters: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const attendanceSchema = new mongoose.Schema({
  site: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: [true, 'Site is required'],
  },
  worker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Worker is required'],
  },
  // Stored as YYYY-MM-DD to enforce one record per worker per day cleanly
  date: {
    type: String,
    required: [true, 'Date is required'],
    match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'half_day'],
    required: true,
    default: 'present',
  },
  checkInTime: {
    type: Date,
    default: null,
  },
  checkOutTime: {
    type: Date,
    default: null,
  },
  checkInLocation: {
    type: locationLogSchema,
    default: null,
  },
  checkOutLocation: {
    type: locationLogSchema,
    default: null,
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'markedBy user is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Prevent duplicate attendance entries for the same worker on the same day
attendanceSchema.index({ worker: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
