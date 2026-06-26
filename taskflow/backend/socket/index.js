const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

let io;

/**
 * Initialize Socket.io with the HTTP server
 */
const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  // Authenticate socket connections via JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication token missing'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`🔌 Socket connected: ${user.name} (${socket.id})`);

    // Join user's personal room for direct notifications
    socket.join(`user:${user._id}`);

    // Mark user online
    User.findByIdAndUpdate(user._id, { isOnline: true }).catch(console.error);

    // Join a project room
    socket.on('project:join', (projectId) => {
      socket.join(`project:${projectId}`);
      console.log(`${user.name} joined project room: ${projectId}`);
    });

    // Leave a project room
    socket.on('project:leave', (projectId) => {
      socket.leave(`project:${projectId}`);
    });

    // Typing indicator inside a task's comment box
    socket.on('comment:typing', ({ projectId, taskId }) => {
      socket.to(`project:${projectId}`).emit('comment:typing', {
        user: { _id: user._id, name: user.name, avatarColor: user.avatarColor },
        taskId,
      });
    });

    socket.on('comment:stop_typing', ({ projectId, taskId }) => {
      socket.to(`project:${projectId}`).emit('comment:stop_typing', {
        userId: user._id,
        taskId,
      });
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`🔌 Socket disconnected: ${user.name}`);
      try {
        await User.findByIdAndUpdate(user._id, {
          isOnline: false,
          lastSeen: new Date(),
        });
      } catch (err) {
        console.error('Error updating user offline status:', err.message);
      }
    });
  });

  return io;
};

/**
 * Get the initialized io instance
 */
const getIO = () => {
  if (!io) {
    console.warn('Socket.io not initialized yet');
    return null;
  }
  return io;
};

module.exports = { initSocket, getIO };
