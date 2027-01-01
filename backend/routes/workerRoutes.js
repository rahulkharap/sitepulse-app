const express = require('express');

const Site = require('../models/Site');
const Attendance = require('../models/Attendance');
const { protect, authorize } = require('../middleware/auth');
const { getTodayDateString } = require('../utils/date');
const { getDistanceMeters, parseCoordinates } = require('../utils/geo');

const router = express.Router();

const SITE_PUBLIC_FIELDS = 'name location coordinates geofenceRadiusMeters status overallProgress';

// Every worker route requires a valid JWT and role === 'worker'
router.use(protect, authorize('worker'));

// @route   GET /api/worker/site
// @desc    Get assigned site details and today's attendance record for the logged-in worker
// @access  Private (Worker)
router.get('/site', async (req, res, next) => {
  try {
    if (!req.user.assignedSite) {
      return res.status(200).json({
        success: true,
        site: null,
        todayAttendance: null,
        message: 'You are not assigned to a site yet',
      });
    }

    const today = getTodayDateString();
    const [site, todayAttendance] = await Promise.all([
      Site.findById(req.user.assignedSite).select(SITE_PUBLIC_FIELDS),
      Attendance.findOne({ worker: req.user._id, date: today }),
    ]);

    if (!site) {
      return res.status(200).json({
        success: true,
        site: null,
        todayAttendance: null,
        message: 'Assigned site could not be found',
      });
    }

    res.status(200).json({
      success: true,
      date: today,
      site,
      todayAttendance,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/worker/check-in
// @desc    Geofenced worker self check-in for today
// @access  Private (Worker)
router.post('/check-in', async (req, res, next) => {
  try {
    const coords = parseCoordinates(req.body.lat, req.body.lng);

    if (!coords) {
      return res.status(400).json({
        success: false,
        message: 'Valid GPS coordinates (lat, lng) are required',
      });
    }

    const { lat, lng } = coords;

    if (!req.user.assignedSite) {
      return res.status(400).json({
        success: false,
        message: 'You are not assigned to any site. Contact your admin.',
      });
    }

    const site = await Site.findById(req.user.assignedSite);
    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Assigned site not found',
      });
    }

    const today = getTodayDateString();
    const existing = await Attendance.findOne({ worker: req.user._id, date: today });

    if (existing && existing.checkInTime) {
      return res.status(400).json({
        success: false,
        message: 'Already checked in today',
      });
    }

    const distanceMeters = getDistanceMeters(
      lat,
      lng,
      site.coordinates.lat,
      site.coordinates.lng
    );

    if (distanceMeters > site.geofenceRadiusMeters) {
      return res.status(400).json({
        success: false,
        message: `You are ${distanceMeters}m away from site. Must be within ${site.geofenceRadiusMeters}m to check in.`,
        distanceMeters,
        allowedRadiusMeters: site.geofenceRadiusMeters,
      });
    }

    const now = new Date();
    const checkInLocation = { lat, lng, distanceMeters };

    let attendance;
    if (existing) {
      // Update existing record (e.g., engineer had pre-marked status without GPS check-in)
      existing.site = site._id;
      existing.status = 'present';
      existing.checkInTime = now;
      existing.checkInLocation = checkInLocation;
      existing.markedBy = req.user._id;
      attendance = await existing.save();
    } else {
      attendance = await Attendance.create({
        site: site._id,
        worker: req.user._id,
        date: today,
        status: 'present',
        checkInTime: now,
        checkInLocation,
        markedBy: req.user._id,
      });
    }

    res.status(201).json({
      success: true,
      message: `Checked in successfully (${distanceMeters}m from site)`,
      attendance,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/worker/check-out
// @desc    Worker self check-out for today
// @access  Private (Worker)
router.post('/check-out', async (req, res, next) => {
  try {
    const coords = parseCoordinates(req.body.lat, req.body.lng);

    if (!coords) {
      return res.status(400).json({
        success: false,
        message: 'Valid GPS coordinates (lat, lng) are required',
      });
    }

    const { lat, lng } = coords;

    const today = getTodayDateString();
    const existing = await Attendance.findOne({ worker: req.user._id, date: today });

    if (!existing || !existing.checkInTime) {
      return res.status(400).json({
        success: false,
        message: 'You must check in first',
      });
    }

    if (existing.checkOutTime) {
      return res.status(400).json({
        success: false,
        message: 'Already checked out today',
      });
    }

    const site = await Site.findById(existing.site);
    const distanceMeters = site
      ? getDistanceMeters(lat, lng, site.coordinates.lat, site.coordinates.lng)
      : 0;

    existing.checkOutTime = new Date();
    existing.checkOutLocation = { lat, lng, distanceMeters };
    const attendance = await existing.save();

    res.status(200).json({
      success: true,
      message: 'Checked out successfully',
      attendance,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/worker/attendance
// @desc    Get the logged-in worker's attendance history (most recent first)
// @access  Private (Worker)
router.get('/attendance', async (req, res, next) => {
  try {
    const records = await Attendance.find({ worker: req.user._id })
      .populate('site', 'name location')
      .populate('markedBy', 'name role')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: records.length,
      attendance: records,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
