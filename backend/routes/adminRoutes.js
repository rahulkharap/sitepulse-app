const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const Site = require('../models/Site');
const Attendance = require('../models/Attendance');
const ProgressUpdate = require('../models/ProgressUpdate');
const { protect, authorize } = require('../middleware/auth');
const { getTodayDateString } = require('../utils/date');
const { parseCoordinates } = require('../utils/geo');

const router = express.Router();

const USER_PUBLIC_FIELDS = 'name email phone role assignedSite assignedSites createdAt';
const SITE_SUMMARY_FIELDS = 'name location status overallProgress';

// Every admin route requires a valid JWT and role === 'admin'
router.use(protect, authorize('admin'));

/**
 * Helper to summarize attendance records for a list of workers.
 */
const summarizeAttendance = (records, totalWorkers) => {
  let present = 0;
  let halfDay = 0;
  let absent = 0;

  for (const record of records) {
    if (record.status === 'present') present += 1;
    else if (record.status === 'half_day') halfDay += 1;
    else if (record.status === 'absent') absent += 1;
  }

  const unmarked = Math.max(totalWorkers - (present + halfDay + absent), 0);

  return {
    present,
    halfDay,
    absent,
    unmarked,
    total: totalWorkers,
  };
};

// @route   GET /api/admin/dashboard
// @desc    Executive overview across all sites for today
// @access  Private (Admin)
router.get('/dashboard', async (_req, res, next) => {
  try {
    const today = getTodayDateString();

    const [sites, workerDocs, todayAttendance] = await Promise.all([
      Site.find()
        .populate('engineers', 'name email phone role')
        .populate('workers', 'name email phone role')
        .sort({ createdAt: -1 }),
      User.find({ role: 'worker' }).select('_id'),
      Attendance.find({ date: today }),
    ]);

    const totalWorkers = workerDocs.length;
    const activeWorkerIds = new Set(workerDocs.map((w) => w._id.toString()));
    const validTodayAttendance = todayAttendance.filter((r) =>
      activeWorkerIds.has(r.worker.toString())
    );

    const siteIds = sites.map((site) => site._id);

    // Fetch latest progress updates in a single query instead of one per site (avoids N+1)
    const allUpdates = await ProgressUpdate.find({ site: { $in: siteIds } })
      .populate('engineer', 'name email role')
      .sort({ createdAt: -1 });

    const latestUpdateBySite = new Map();
    for (const update of allUpdates) {
      const siteKey = update.site.toString();
      if (!latestUpdateBySite.has(siteKey)) {
        latestUpdateBySite.set(siteKey, update);
      }
    }

    const attendanceBySite = new Map();
    for (const record of validTodayAttendance) {
      const siteKey = record.site.toString();
      if (!attendanceBySite.has(siteKey)) {
        attendanceBySite.set(siteKey, []);
      }
      attendanceBySite.get(siteKey).push(record);
    }

    const lowStockAlerts = [];
    let progressSum = 0;

    const siteSnapshots = sites.map((site) => {
      const siteKey = site._id.toString();
      const siteWorkerIds = new Set(site.workers.map((w) => w._id.toString()));
      // Only count attendance for workers currently assigned to this site
      const siteAttendance = (attendanceBySite.get(siteKey) || []).filter((r) =>
        siteWorkerIds.has(r.worker.toString())
      );
      const attendanceSummary = summarizeAttendance(siteAttendance, site.workers.length);

      progressSum += site.overallProgress;

      for (const material of site.materials) {
        if (material.stock <= material.minThreshold) {
          lowStockAlerts.push({
            siteId: site._id,
            siteName: site.name,
            materialName: material.name,
            unit: material.unit,
            stock: material.stock,
            minThreshold: material.minThreshold,
          });
        }
      }

      return {
        site: {
          _id: site._id,
          name: site.name,
          location: site.location,
          coordinates: site.coordinates,
          geofenceRadiusMeters: site.geofenceRadiusMeters,
          status: site.status,
          overallProgress: site.overallProgress,
          engineers: site.engineers,
          workerCount: site.workers.length,
        },
        attendanceToday: attendanceSummary,
        latestProgressUpdate: latestUpdateBySite.get(siteKey) || null,
        materials: site.materials,
      };
    });

    const overallAttendance = summarizeAttendance(validTodayAttendance, totalWorkers);
    const averageProgress = sites.length > 0 ? Math.round(progressSum / sites.length) : 0;

    res.status(200).json({
      success: true,
      date: today,
      summary: {
        totalSites: sites.length,
        totalWorkers,
        presentToday: overallAttendance.present + overallAttendance.halfDay,
        attendanceBreakdown: overallAttendance,
        lowStockAlertCount: lowStockAlerts.length,
        averageProgress,
      },
      lowStockAlerts,
      sites: siteSnapshots,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/admin/sites
// @desc    Create a new construction site
// @access  Private (Admin)
router.post('/sites', async (req, res, next) => {
  try {
    const {
      name,
      location,
      coordinates,
      geofenceRadiusMeters,
      status,
      overallProgress,
      materials,
    } = req.body;

    if (!name || !location || !coordinates) {
      return res.status(400).json({
        success: false,
        message: 'Name, location, and coordinates ({ lat, lng }) are required',
      });
    }

    const coords = parseCoordinates(coordinates.lat, coordinates.lng);
    if (!coords) {
      return res.status(400).json({
        success: false,
        message: 'Coordinates must contain valid numeric lat (-90..90) and lng (-180..180)',
      });
    }

    const site = await Site.create({
      name,
      location,
      coordinates: coords,
      ...(geofenceRadiusMeters !== undefined && {
        geofenceRadiusMeters: Number(geofenceRadiusMeters),
      }),
      ...(status !== undefined && { status }),
      ...(overallProgress !== undefined && { overallProgress: Number(overallProgress) }),
      ...(Array.isArray(materials) && { materials }),
    });

    res.status(201).json({
      success: true,
      site,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/admin/sites
// @desc    List all construction sites with populated engineers and workers
// @access  Private (Admin)
router.get('/sites', async (_req, res, next) => {
  try {
    const sites = await Site.find()
      .populate('engineers', 'name email phone role')
      .populate('workers', 'name email phone role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: sites.length,
      sites,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/admin/users
// @desc    List all engineers and workers (filterable by ?role=engineer|worker)
// @access  Private (Admin)
router.get('/users', async (req, res, next) => {
  try {
    const { role } = req.query;
    const filter = { role: { $in: ['engineer', 'worker'] } };

    if (role !== undefined) {
      if (!['engineer', 'worker'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role filter. Use 'engineer' or 'worker'.",
        });
      }
      filter.role = role;
    }

    const users = await User.find(filter)
      .select(USER_PUBLIC_FIELDS)
      .populate('assignedSites', SITE_SUMMARY_FIELDS)
      .populate('assignedSite', SITE_SUMMARY_FIELDS)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/admin/users
// @desc    Create a new Site Engineer or Worker
// @access  Private (Admin)
router.post('/users', async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and role are required',
      });
    }

    if (!['engineer', 'worker'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be either 'engineer' or 'worker'",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      phone: phone || '',
      role,
    });

    res.status(201).json({
      success: true,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

// @route   PATCH /api/admin/sites/:siteId/assign
// @desc    Assign an engineer (multi-site allowed) or worker (single active site) to a site
// @access  Private (Admin)
router.patch('/sites/:siteId/assign', async (req, res, next) => {
  try {
    const { siteId } = req.params;
    const { userId } = req.body;

    if (!mongoose.isValidObjectId(siteId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid siteId',
      });
    }

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid userId is required',
      });
    }

    const [site, user] = await Promise.all([
      Site.findById(siteId),
      User.findById(userId),
    ]);

    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Site not found',
      });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Admins cannot be assigned to individual sites',
      });
    }

    let previousSiteId = null;

    if (user.role === 'engineer') {
      // Engineers can oversee multiple sites simultaneously
      await Promise.all([
        Site.findByIdAndUpdate(site._id, { $addToSet: { engineers: user._id } }),
        User.findByIdAndUpdate(user._id, { $addToSet: { assignedSites: site._id } }),
      ]);
    } else if (user.role === 'worker') {
      // Workers can only belong to ONE active site: remove from previous site if reassigning
      if (user.assignedSite && user.assignedSite.toString() !== site._id.toString()) {
        previousSiteId = user.assignedSite;
        await Site.findByIdAndUpdate(previousSiteId, {
          $pull: { workers: user._id },
        });
      }

      await Promise.all([
        Site.findByIdAndUpdate(site._id, { $addToSet: { workers: user._id } }),
        User.findByIdAndUpdate(user._id, { $set: { assignedSite: site._id } }),
      ]);
    }

    const [updatedSite, updatedUser] = await Promise.all([
      Site.findById(site._id)
        .populate('engineers', 'name email phone role')
        .populate('workers', 'name email phone role'),
      User.findById(user._id)
        .select(USER_PUBLIC_FIELDS)
        .populate('assignedSites', SITE_SUMMARY_FIELDS)
        .populate('assignedSite', SITE_SUMMARY_FIELDS),
    ]);

    res.status(200).json({
      success: true,
      message: previousSiteId
        ? `${updatedUser.name} reassigned from previous site to ${updatedSite.name}`
        : `${updatedUser.name} assigned to ${updatedSite.name}`,
      previousSiteId,
      site: updatedSite,
      user: updatedUser.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

// @route   PATCH /api/admin/sites/:siteId/unassign
// @desc    Unassign / revoke an engineer or worker from a site
// @access  Private (Admin)
router.patch('/sites/:siteId/unassign', async (req, res, next) => {
  try {
    const { siteId } = req.params;
    const { userId } = req.body;

    if (!mongoose.isValidObjectId(siteId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid siteId',
      });
    }

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid userId is required',
      });
    }

    const [site, user] = await Promise.all([
      Site.findById(siteId),
      User.findById(userId),
    ]);

    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Site not found',
      });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Admins are not assigned to individual sites',
      });
    }

    if (user.role === 'engineer') {
      await Promise.all([
        Site.findByIdAndUpdate(site._id, { $pull: { engineers: user._id } }),
        User.findByIdAndUpdate(user._id, { $pull: { assignedSites: site._id } }),
      ]);
    } else if (user.role === 'worker') {
      const updates = [
        Site.findByIdAndUpdate(site._id, { $pull: { workers: user._id } }),
      ];

      if (user.assignedSite && user.assignedSite.toString() === site._id.toString()) {
        updates.push(
          User.findByIdAndUpdate(user._id, { $set: { assignedSite: null } })
        );
      }

      await Promise.all(updates);
    }

    const [updatedSite, updatedUser] = await Promise.all([
      Site.findById(site._id)
        .populate('engineers', 'name email phone role')
        .populate('workers', 'name email phone role'),
      User.findById(user._id)
        .select(USER_PUBLIC_FIELDS)
        .populate('assignedSites', SITE_SUMMARY_FIELDS)
        .populate('assignedSite', SITE_SUMMARY_FIELDS),
    ]);

    res.status(200).json({
      success: true,
      message: `${updatedUser.name} removed from ${updatedSite.name}`,
      site: updatedSite,
      user: updatedUser.toJSON(),
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/admin/users/:userId
// @desc    Delete an engineer or worker and clean up all site references
// @access  Private (Admin)
router.delete('/users/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid userId',
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prevent deleting admin accounts or self-deletion
    if (user.role === 'admin' || user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete an admin account',
      });
    }

    // Remove dangling user references from all sites before deleting the user
    await Site.updateMany(
      {},
      { $pull: { engineers: user._id, workers: user._id } }
    );

    await User.findByIdAndDelete(user._id);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
