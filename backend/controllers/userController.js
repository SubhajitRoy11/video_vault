const User = require('../models/User');
const Video = require('../models/Video');
const logger = require('../utils/logger');

/**
 * GET /api/users  (admin only)
 */
const listUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search, isActive } = req.query;
    const query = { organization: req.user.organization };

    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { username: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id  (admin only)
 */
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id  (admin only)
 */
const updateUser = async (req, res, next) => {
  try {
    const { role, isActive, organization, username, email } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // Prevent admin from demoting themselves
    if (req.params.id === req.user._id.toString() && role && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot change your own role.' });
    }

    if (role !== undefined) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;
    if (organization !== undefined) user.organization = organization;
    if (username !== undefined) user.username = username;
    if (email !== undefined) user.email = email;

    await user.save();
    logger.info(`User ${user._id} updated by admin ${req.user._id}`);

    res.json({ success: true, message: 'User updated.', user });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/:id  (admin only)
 */
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account.' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    logger.info(`User ${req.params.id} deleted by admin ${req.user._id}`);
    res.json({ success: true, message: 'User deleted.' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users/:id/assign-video  (admin only)
 * Assign a video to a viewer user
 */
const assignVideo = async (req, res, next) => {
  try {
    const { videoId } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (user.role !== 'viewer') {
      return res.status(400).json({ success: false, message: 'Video assignment is only for viewer role.' });
    }

    if (!user.assignedVideos.includes(videoId)) {
      user.assignedVideos.push(videoId);
      await user.save();
    }

    res.json({ success: true, message: 'Video assigned.', assignedVideos: user.assignedVideos });
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, getUser, updateUser, deleteUser, assignVideo };
