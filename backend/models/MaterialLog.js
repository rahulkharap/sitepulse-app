const mongoose = require('mongoose');

const materialLogSchema = new mongoose.Schema({
  site: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: [true, 'Site is required'],
  },
  engineer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Engineer is required'],
  },
  materialName: {
    type: String,
    required: [true, 'Material name is required'],
    trim: true,
  },
  unit: {
    type: String,
    required: [true, 'Material unit is required'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['received', 'used'],
    required: [true, 'Log type (received or used) is required'],
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    validate: {
      validator: (value) => typeof value === 'number' && value > 0,
      message: 'Quantity must be greater than 0',
    },
  },
  notes: {
    type: String,
    trim: true,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('MaterialLog', materialLogSchema);
