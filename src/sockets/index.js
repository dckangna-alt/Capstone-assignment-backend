const jwt = require('jsonwebtoken');
const User = require('../models/User');
const bus = require('../utils/bus');

module.exports = function initSockets(io) {
  const announceViewers = (room) =>
    io.to(room).emit('viewers', { showId: room.split(':')[1], count: io.sockets.adapter.rooms.get(room)?.size || 0 });

  // Optional login on the socket (guests can watch seats; users get notifications; admins get alerts)
  io.use(async (socket, next) => {
    try {
      const t = socket.handshake.auth?.token;
      if (t) socket.user = await User.findById(jwt.verify(t, process.env.JWT_SECRET).id);
    } catch { /* guest */ }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
      if (socket.user.role === 'admin') socket.join('admins');
    }
    socket.on('show:watch', (id) => { const room = `show:${id}`; socket.join(room); announceViewers(room); });
    socket.on('show:unwatch', (id) => { const room = `show:${id}`; socket.leave(room); announceViewers(room); });
    socket.on('disconnecting', () => {
      for (const room of socket.rooms) if (room.startsWith('show:')) setImmediate(() => announceViewers(room));
    });
  });

  bus.on('seats:update', (p) => {
    io.to(`show:${p.showId}`).emit('seats:update', p);                                 // people on the seat page
    io.emit('show:left', { showId: p.showId, seatsLeft: p.seatsLeft });                // showtime pills everywhere
  });
  bus.on('booking:confirmed', (p) => {
    io.to(`user:${p.userId}`).emit('booking:confirmed', p);
    io.to('admins').emit('admin:booking', p);
  });
};
