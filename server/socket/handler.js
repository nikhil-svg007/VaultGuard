const jwt = require('jsonwebtoken');

let ioInstance;

// Initialize socket handling
const setupSocket = (io) => {
  ioInstance = io;

  // Middleware to authenticate socket connections
  // The token is passed in connection handshake to securely identify the user
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (User: ${socket.user.userId})`);

    // Join rooms based on user role
    // Admins and analysts join the 'staff' room to receive global alerts
    if (socket.user.role === 'admin' || socket.user.role === 'analyst') {
      socket.join('staff');
    }

    // All users join a personal room based on their user ID to receive direct updates
    socket.join(socket.user.userId);

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

// Helper to emit events to all admins and analysts
const emitToStaff = (event, data) => {
  if (ioInstance) {
    ioInstance.to('staff').emit(event, data);
  }
};

// Helper to emit events to a specific user
const emitToUser = (userId, event, data) => {
  if (ioInstance) {
    ioInstance.to(userId).emit(event, data);
  }
};

module.exports = { setupSocket, emitToStaff, emitToUser };
