const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Socket authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (user: ${socket.userId})`);

    // Join user-specific room for targeted updates
    socket.join(`user:${socket.userId}`);

    socket.on('join_video', (videoId) => {
      socket.join(`video:${videoId}`);
      logger.info(`Socket ${socket.id} joined video room: ${videoId}`);
    });

    socket.on('leave_video', (videoId) => {
      socket.leave(`video:${videoId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (${reason})`);
    });

    socket.on('error', (err) => {
      logger.error(`Socket error for ${socket.id}: ${err.message}`);
    });
  });

  logger.info('✅ Socket.io initialized');
  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

/**
 * Emit processing progress to a specific user and video room
 */
const emitProgress = (userId, videoId, data) => {
  if (!io) return;
  io.to(`user:${userId}`).emit('processing_progress', { videoId, ...data });
  io.to(`video:${videoId}`).emit('processing_progress', { videoId, ...data });
};

/**
 * Emit processing complete event
 */
const emitComplete = (userId, videoId, data) => {
  if (!io) return;
  io.to(`user:${userId}`).emit('processing_complete', { videoId, ...data });
  io.to(`video:${videoId}`).emit('processing_complete', { videoId, ...data });
};

/**
 * Emit processing error event
 */
const emitError = (userId, videoId, error) => {
  if (!io) return;
  io.to(`user:${userId}`).emit('processing_error', { videoId, error });
};

module.exports = { initSocket, getIO, emitProgress, emitComplete, emitError };
