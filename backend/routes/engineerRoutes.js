const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const Site = require('../models/Site');
const Attendance = require('../models/Attendance');
const ProgressUpdate = require('../models/ProgressUpdate');
const MaterialLog = require('../models/MaterialLog');
const { protect, authorize } = require('../middleware/auth');
const { getTodayDateString } = require('../utils/date');
const { upload, removeUploadedFile } = require('../utils/upload');

const router = express.Router();

// Every engineer route requires a valid JWT and role === 'engineer'
router.use(protect, authorize('engineer'));

/**
 * Ensures the logged-in engineer is assigned to :siteId before allowing access.
 * Attaches the loaded Site document to req.site for downstream handlers.
 */
const verifyAssignedSite = async (req, res, next) => {
  try {
    const { siteId } = req.params;

    if (!mongoose.isValidObjectId(siteId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid siteId',
      });
    }

    const isAssigned = (req.user.assignedSites || []).some(
      (id) => id.toString() === siteId
    );

    if (!isAssigned) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you are not assigned to this site',
      });
    }

    const site = await Site.findById(siteId);
    if (!site) {
      return res.status(404).json({
        success: false,
        message: 'Site not found',
      });
    }

    req.site = site;
    next();
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/engineer/sites
// @desc    List only sites assigned to the logged-in engineer with today's summary
// @access  Private (Engineer)
router.get('/sites', async (req, res, next) => {
  try {
    const today = getTodayDateString();
    const assignedIds = req.user.assignedSites || [];

    const sites = await Site.find({ _id: { $in: assignedIds } }).sort({ createdAt: -1 });
    const siteIds = sites.map((s) => s._id);

    const todayAttendance = await Attendance.find({
      site: { $in: siteIds },
      date: today,
    });

    const attendanceBySite = new Map();
    for (const record of todayAttendance) {
      const key = record.site.toString();
      if (!attendanceBySite.has(key)) {
        attendanceBySite.set(key, []);
      }
      attendanceBySite.get(key).push(record);
    }

    const result = sites.map((site) => {
      const assignedWorkerIds = new Set(site.workers.map((id) => id.toString()));
      // Only count attendance for workers currently assigned to this site
      const records = (attendanceBySite.get(site._id.toString()) || []).filter((r) =>
        assignedWorkerIds.has(r.worker.toString())
      );
      let present = 0;
      let halfDay = 0;
      let absent = 0;

      for (const r of records) {
        if (r.status === 'present') present += 1;
        else if (r.status === 'half_day') halfDay += 1;
        else if (r.status === 'absent') absent += 1;
      }

      const totalWorkers = site.workers.length;
      const unmarked = Math.max(totalWorkers - (present + halfDay + absent), 0);

      return {
        _id: site._id,
        name: site.name,
        location: site.location,
        coordinates: site.coordinates,
        geofenceRadiusMeters: site.geofenceRadiusMeters,
        status: site.status,
        overallProgress: site.overallProgress,
        materials: site.materials,
        lowStockCount: site.materials.filter((m) => m.stock <= m.minThreshold).length,
        attendanceToday: {
          date: today,
          present,
          halfDay,
          absent,
          unmarked,
          total: totalWorkers,
        },
      };
    });

    res.status(200).json({
      success: true,
      date: today,
      count: result.length,
      sites: result,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/engineer/sites/:siteId/workers
// @desc    Get assigned workers for a site merged with today's attendance status
// @access  Private (Engineer, assigned site only)
router.get('/sites/:siteId/workers', verifyAssignedSite, async (req, res, next) => {
  try {
    const today = getTodayDateString();

    const [workers, attendanceRecords] = await Promise.all([
      User.find({ _id: { $in: req.site.workers }, role: 'worker' })
        .select('name email phone role assignedSite')
        .sort({ name: 1 }),
      Attendance.find({ site: req.site._id, date: today }),
    ]);

    const attendanceByWorker = new Map(
      attendanceRecords.map((record) => [record.worker.toString(), record])
    );

    const workersWithAttendance = workers.map((worker) => {
      const todayAttendance = attendanceByWorker.get(worker._id.toString()) || null;
      return {
        ...worker.toJSON(),
        todayStatus: todayAttendance ? todayAttendance.status : 'unmarked',
        todayAttendance,
      };
    });

    res.status(200).json({
      success: true,
      date: today,
      siteId: req.site._id,
      siteName: req.site.name,
      count: workersWithAttendance.length,
      workers: workersWithAttendance,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/engineer/sites/:siteId/attendance
// @desc    Mark or update daily attendance for a worker (upsert on worker + date)
// @access  Private (Engineer, assigned site only)
router.post('/sites/:siteId/attendance', verifyAssignedSite, async (req, res, next) => {
  try {
    const { workerId, status } = req.body;

    if (!workerId || !mongoose.isValidObjectId(workerId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid workerId is required',
      });
    }

    if (!['present', 'absent', 'half_day'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'present', 'absent', or 'half_day'",
      });
    }

    const belongsToSite = req.site.workers.some((id) => id.toString() === workerId);
    if (!belongsToSite) {
      return res.status(400).json({
        success: false,
        message: 'This worker is not assigned to the selected site',
      });
    }

    const today = getTodayDateString();

    const attendance = await Attendance.findOneAndUpdate(
      { worker: workerId, date: today },
      {
        $set: {
          site: req.site._id,
          status,
          markedBy: req.user._id,
        },
        $setOnInsert: {
          worker: workerId,
          date: today,
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
      }
    ).populate('worker', 'name email phone role');

    res.status(200).json({
      success: true,
      attendance,
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/engineer/sites/:siteId/progress
// @desc    Submit a progress update (multipart/form-data with optional photo) and update site progress
// @access  Private (Engineer, assigned site only)
router.post(
  '/sites/:siteId/progress',
  verifyAssignedSite,
  upload.single('photo'),
  async (req, res, next) => {
    try {
      const { title, description, progressPercent } = req.body;

      if (!title || !String(title).trim()) {
        removeUploadedFile(req.file && req.file.path);
        return res.status(400).json({
          success: false,
          message: 'Progress update title is required',
        });
      }

      const parsedProgress = Number(progressPercent);
      if (
        progressPercent === undefined ||
        progressPercent === null ||
        progressPercent === '' ||
        !Number.isFinite(parsedProgress) ||
        parsedProgress < 0 ||
        parsedProgress > 100
      ) {
        removeUploadedFile(req.file && req.file.path);
        return res.status(400).json({
          success: false,
          message: 'progressPercent must be a number between 0 and 100',
        });
      }

      const today = getTodayDateString();
      const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const progressUpdate = await ProgressUpdate.create({
        site: req.site._id,
        engineer: req.user._id,
        date: today,
        title: String(title).trim(),
        description: description ? String(description).trim() : '',
        progressPercent: parsedProgress,
        photoUrl,
      });

      req.site.overallProgress = parsedProgress;
      await req.site.save();

      await progressUpdate.populate('engineer', 'name email role');

      res.status(201).json({
        success: true,
        progressUpdate,
        overallProgress: req.site.overallProgress,
      });
    } catch (error) {
      removeUploadedFile(req.file && req.file.path);
      next(error);
    }
  }
);

// @route   POST /api/engineer/sites/:siteId/materials
// @desc    Log material received or used and atomically update site inventory stock
// @access  Private (Engineer, assigned site only)
router.post('/sites/:siteId/materials', verifyAssignedSite, async (req, res, next) => {
  try {
    const { materialName, unit, type, quantity, notes } = req.body;

    if (!materialName || !String(materialName).trim()) {
      return res.status(400).json({
        success: false,
        message: 'materialName is required',
      });
    }

    if (!['received', 'used'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "type must be either 'received' or 'used'",
      });
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: 'quantity must be a number greater than 0',
      });
    }

    const cleanName = String(materialName).trim();
    const existingMaterial = req.site.materials.find(
      (m) => m.name.toLowerCase() === cleanName.toLowerCase()
    );

    let updatedSite = null;
    let resolvedName = cleanName;
    let resolvedUnit = unit ? String(unit).trim() : '';

    if (type === 'used') {
      if (!existingMaterial) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock: only 0 available`,
        });
      }

      resolvedName = existingMaterial.name;
      resolvedUnit = existingMaterial.unit;

      // Atomic conditional decrement prevents race conditions from making stock negative
      updatedSite = await Site.findOneAndUpdate(
        {
          _id: req.site._id,
          materials: {
            $elemMatch: {
              _id: existingMaterial._id,
              stock: { $gte: qty },
            },
          },
        },
        { $inc: { 'materials.$.stock': -qty } },
        { returnDocument: 'after' }
      );

      if (!updatedSite) {
        const latestSite = await Site.findById(req.site._id);
        const currentMat = latestSite?.materials.id(existingMaterial._id);
        const available = currentMat ? currentMat.stock : 0;
        return res.status(400).json({
          success: false,
          message: `Insufficient stock: only ${available} available`,
        });
      }
    } else {
      // type === 'received'
      if (existingMaterial) {
        resolvedName = existingMaterial.name;
        resolvedUnit = resolvedUnit || existingMaterial.unit;

        updatedSite = await Site.findOneAndUpdate(
          { _id: req.site._id, 'materials._id': existingMaterial._id },
          { $inc: { 'materials.$.stock': qty } },
          { returnDocument: 'after' }
        );
      } else {
        if (!resolvedUnit) {
          return res.status(400).json({
            success: false,
            message: 'unit is required when adding a new material',
          });
        }

        updatedSite = await Site.findByIdAndUpdate(
          req.site._id,
          {
            $push: {
              materials: {
                name: cleanName,
                unit: resolvedUnit,
                stock: qty,
                minThreshold: 0,
              },
            },
          },
          { returnDocument: 'after', runValidators: true }
        );
      }
    }

    const materialLog = await MaterialLog.create({
      site: req.site._id,
      engineer: req.user._id,
      materialName: resolvedName,
      unit: resolvedUnit,
      type,
      quantity: qty,
      notes: notes ? String(notes).trim() : '',
    });

    await materialLog.populate('engineer', 'name email role');

    res.status(201).json({
      success: true,
      materialLog,
      materials: updatedSite.materials,
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/engineer/sites/:siteId/logs
// @desc    Get recent progress updates and material logs for an assigned site
// @access  Private (Engineer, assigned site only)
router.get('/sites/:siteId/logs', verifyAssignedSite, async (req, res, next) => {
  try {
    const requestedLimit = Number(req.query.limit) || 20;
    const limit = Math.min(Math.max(requestedLimit, 1), 100);

    const [progressUpdates, materialLogs] = await Promise.all([
      ProgressUpdate.find({ site: req.site._id })
        .populate('engineer', 'name email role')
        .sort({ createdAt: -1 })
        .limit(limit),
      MaterialLog.find({ site: req.site._id })
        .populate('engineer', 'name email role')
        .sort({ createdAt: -1 })
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      siteId: req.site._id,
      siteName: req.site.name,
      progressUpdates,
      materialLogs,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
