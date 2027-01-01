const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
// Register Site model so .populate('assignedSites' / 'assignedSite') always works
require('../models/Site');
const { protect } = require('../middleware/auth');

const router = express.Router();

const SITE_PUBLIC_FIELDS = 'name location coordinates geofenceRadiusMeters status overallProgress';

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// @route   POST /api/auth/login
// @desc    Authenticate user with email & password and return JWT
// @access  Public
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() })
      .select('+password')
      .populate('assignedSites', SITE_PUBLIC_FIELDS)
      .populate('assignedSite', SITE_PUBLIC_FIELDS);

    if (!user || !(await user.matchPassword(String(password)))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = generateToken(user);

    // toJSON transform strips password automatically
    res.status(200).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/auth/me
// @desc    Get current authenticated user with populated assigned site(s)
// @access  Private
router.get('/me', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('assignedSites', SITE_PUBLIC_FIELDS)
      .populate('assignedSite', SITE_PUBLIC_FIELDS);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
