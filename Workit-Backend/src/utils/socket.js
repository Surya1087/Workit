let io = null;
const User = require('../models/User');
const { verifyToken } = require('@clerk/express');

/**
 * Initialize socket.io with the HTTP server
 * @param {Server} httpServer - HTTP server instance
 * @returns {Server} Socket.io server instance
 */
const initSocket = (httpServer) => {
  const { Server } = require('socket.io');

  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      const verifiedToken = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });
      const clerkUserId = verifiedToken?.sub;
      if (!clerkUserId) return next(new Error('Invalid authentication token'));

      const user = await User.findOne({ clerkUserId }).select('_id');
      if (!user) return next(new Error('User not found'));

      socket.userId = user._id.toString();
      return next();
    } catch (error) {
      console.error('Socket authentication failed:', error.message);
      return next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    console.log(`Socket connected for user ${socket.userId}`);

    socket.on('disconnect', () => {
      console.log(`Socket disconnected for user ${socket.userId}`);
    });
  });

  return io;
};

const getIO = () => io;

const emitToUser = (userId, event, data) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  io.to(`user:${userId}`).emit(event, data);
  console.log(`Emitted ${event} to user ${userId}`);
};

/**
 * Emit an event to all connected clients
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToAll = (event, data) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  io.emit(event, data);
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToAll,
};
