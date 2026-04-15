const router = require('express').Router();
const {
  uploadVideo,
  listVideos,
  getVideo,
  streamVideo,
  updateVideo,
  deleteVideo,
  getStats,
  reprocessVideo,
} = require('../controllers/videoController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, videoMetaSchema, updateVideoSchema } = require('../middleware/validation');
const upload = require('../config/multer');
const { uploadLimiter } = require('../middleware/rateLimiter');

// All video routes require authentication
router.use(authenticate);

// Stats
router.get('/stats', getStats);

// List & Upload
router.get('/', listVideos);
router.post(
  '/upload',
  authorize('editor', 'admin'),
  uploadLimiter,
  upload.single('video'),
  (req, res, next) => {
    // Parse body metadata after multer
    if (req.body.tags && typeof req.body.tags === 'string') {
      try { req.body.tags = JSON.parse(req.body.tags); } catch { /* ignore */ }
    }
    next();
  },
  uploadVideo
);

// Single video operations
router.get('/:id', getVideo);
router.get('/:id/stream', streamVideo);
router.put('/:id', authorize('editor', 'admin'), validate(updateVideoSchema), updateVideo);
router.delete('/:id', authorize('editor', 'admin'), deleteVideo);
router.post('/:id/reprocess', authorize('admin'), reprocessVideo);

module.exports = router;
