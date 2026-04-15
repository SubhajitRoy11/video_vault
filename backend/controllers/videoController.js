const path = require('path');
const fs = require('fs');
const Video = require('../models/Video');
const { processVideo } = require('../services/videoProcessor');
const logger = require('../utils/logger');

/**
 * POST /api/videos/upload
 * Accepts multipart/form-data: file + metadata fields
 */
const uploadVideo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No video file provided.' });
    }

    let tags = req.body.tags || [];
    if (typeof tags === 'string') {
      try { tags = JSON.parse(tags); } catch { tags = tags.split(',').map((t) => t.trim()); }
    }

    const video = await Video.create({
      title: req.body.title || req.file.originalname,
      description: req.body.description || '',
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
      organization: req.user.organization || 'default',
      tags,
      category: req.body.category || 'uncategorized',
      isPublic: req.body.isPublic === 'true',
      processingStatus: 'pending',
    });

    logger.info(`Video uploaded: ${video._id} by user ${req.user._id}`);

    // Respond immediately; processing runs in background
    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully. Processing started.',
      video: video.toJSON(),
    });

    // Kick off async processing pipeline (non-blocking)
    processVideo(video._id.toString(), req.user._id.toString()).catch((err) => {
      logger.error(`Background processing error: ${err.message}`);
    });
  } catch (err) {
    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
};

/**
 * GET /api/videos
 * List videos with filtering, pagination, sorting (multi-tenant)
 */
const listVideos = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      status,
      sensitivity,
      search,
      category,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      startDate,
      endDate,
    } = req.query;

    // Build base query with tenant isolation
    const query = { isDeleted: false };

    if (req.user.role === 'admin') {
      // Admin sees all videos in their organization
      query.organization = req.user.organization;
    } else if (req.user.role === 'viewer') {
      // Viewers see only assigned videos
      query._id = { $in: req.user.assignedVideos };
    } else {
      // Editors see their own uploads
      query.uploadedBy = req.user._id;
    }

    // Filters
    if (status) query.processingStatus = status;
    if (sensitivity) query.sensitivityStatus = sensitivity;
    if (category) query.category = category;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Full-text search
    if (search) {
      query.$text = { $search: search };
    }

    const sortOptions = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [videos, total] = await Promise.all([
      Video.find(query)
        .populate('uploadedBy', 'username email role')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .lean({ virtuals: true }),
      Video.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: videos,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
        hasNext: skip + videos.length < total,
        hasPrev: parseInt(page) > 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/videos/:id
 * Get single video metadata
 */
const getVideo = async (req, res, next) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      isDeleted: false,
    }).populate('uploadedBy', 'username email role');

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    // Check access
    if (!req.user.canAccessVideo(video)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, video: video.toJSON() });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/videos/:id/stream
 * HTTP Range request streaming
 */
const streamVideo = async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, isDeleted: false });

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    if (!req.user.canAccessVideo(video)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    if (!video.streamingReady) {
      return res.status(202).json({
        success: false,
        message: 'Video is still being processed.',
        processingStatus: video.processingStatus,
        processingProgress: video.processingProgress,
      });
    }

    const filePath = path.resolve(video.filePath);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Video file not found.' });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Parse Range header: "bytes=start-end"
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize) {
        return res.status(416).set('Content-Range', `bytes */${fileSize}`).end();
      }

      const chunkSize = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': video.mimeType,
        'Cache-Control': 'public, max-age=3600',
      });

      fileStream.pipe(res);

      fileStream.on('error', (err) => {
        logger.error(`Stream error for video ${video._id}: ${err.message}`);
        if (!res.headersSent) res.status(500).end();
      });
    } else {
      // Full file request
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': video.mimeType,
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(filePath).pipe(res);
    }

    // Increment view count async
    Video.findByIdAndUpdate(video._id, { $inc: { viewCount: 1 } }).exec();
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/videos/:id
 * Update video metadata (editor or admin, own video)
 */
const updateVideo = async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, isDeleted: false });
    if (!video) return res.status(404).json({ success: false, message: 'Video not found.' });

    if (
      req.user.role !== 'admin' &&
      video.uploadedBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const allowed = ['title', 'description', 'tags', 'category', 'isPublic'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) video[field] = req.body[field];
    });

    await video.save();
    res.json({ success: true, message: 'Video updated.', video: video.toJSON() });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/videos/:id
 * Soft-delete (admin or owner)
 */
const deleteVideo = async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, isDeleted: false });
    if (!video) return res.status(404).json({ success: false, message: 'Video not found.' });

    if (
      req.user.role !== 'admin' &&
      video.uploadedBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    video.isDeleted = true;
    await video.save();

    logger.info(`Video soft-deleted: ${video._id} by ${req.user._id}`);
    res.json({ success: true, message: 'Video deleted.' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/videos/stats
 * Dashboard stats for current user/org
 */
const getStats = async (req, res, next) => {
  try {
    const baseQuery = { isDeleted: false };
    if (req.user.role !== 'admin') baseQuery.uploadedBy = req.user._id;
    else baseQuery.organization = req.user.organization;

    const [total, byStatus, bySensitivity, recentVideos] = await Promise.all([
      Video.countDocuments(baseQuery),
      Video.aggregate([
        { $match: baseQuery },
        { $group: { _id: '$processingStatus', count: { $sum: 1 } } },
      ]),
      Video.aggregate([
        { $match: { ...baseQuery, sensitivityStatus: { $ne: 'pending' } } },
        { $group: { _id: '$sensitivityStatus', count: { $sum: 1 } } },
      ]),
      Video.find(baseQuery).sort({ createdAt: -1 }).limit(5).lean({ virtuals: true }),
    ]);

    const statusMap = byStatus.reduce((acc, { _id, count }) => ({ ...acc, [_id]: count }), {});
    const sensitivityMap = bySensitivity.reduce(
      (acc, { _id, count }) => ({ ...acc, [_id]: count }), {}
    );

    res.json({
      success: true,
      stats: {
        total,
        processing: statusMap.processing || 0,
        completed: statusMap.completed || 0,
        failed: statusMap.failed || 0,
        pending: statusMap.pending || 0,
        safe: sensitivityMap.safe || 0,
        flagged: sensitivityMap.flagged || 0,
        review: sensitivityMap.review || 0,
      },
      recentVideos,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/videos/:id/reprocess
 * Re-trigger the processing pipeline (admin only)
 */
const reprocessVideo = async (req, res, next) => {
  try {
    const video = await Video.findOne({ _id: req.params.id, isDeleted: false });
    if (!video) return res.status(404).json({ success: false, message: 'Video not found.' });

    await Video.findByIdAndUpdate(req.params.id, {
      processingStatus: 'pending',
      processingStage: 'upload',
      processingProgress: 0,
      processingError: null,
      sensitivityStatus: 'pending',
      sensitivityScore: null,
      streamingReady: false,
    });

    res.json({ success: true, message: 'Reprocessing started.' });

    processVideo(req.params.id, req.user._id.toString()).catch((err) => {
      logger.error(`Reprocess error: ${err.message}`);
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadVideo,
  listVideos,
  getVideo,
  streamVideo,
  updateVideo,
  deleteVideo,
  getStats,
  reprocessVideo,
};
