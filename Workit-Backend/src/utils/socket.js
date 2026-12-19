let io = null;
const { verifyToken } = require('@clerk/express');
const User = require('../models/User');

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

  // Resolve the room from the verified session, never from a client-supplied user ID.
  io.use(async (socket, next) => {
    try {
      const { sub } = await verifyToken(socket.handshake.auth.token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });
      if (!sub) throw new Error();
      const user = await User.findOne({ clerkUserId: sub });
      if (!user) throw new Error();
      socket.data.userId = String(user._id);
      next();
    } catch {
      next(new Error('Sign in to connect'));
    }
  });
  io.on('connection', socket => socket.join('user:' + socket.data.userId));

  return io;
};

const getIO = () => io;

const emitToUser = (userId, event, data) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  io.to('user:' + userId).emit(event, data);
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
