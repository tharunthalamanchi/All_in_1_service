const socketIo = require('socket.io');

const initSocket = (server) => {
  const io = socketIo(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    // Join a specific room based on Order ID or Booking ID
    socket.on('join_tracking_room', (roomId) => {
      socket.join(roomId);
    });

    // Delivery/Worker emits their location to the room
    socket.on('update_location', (data) => {
      // data = { roomId, lat, lng }
      io.to(data.roomId).emit('location_updated', {
        lat: data.lat,
        lng: data.lng,
        timestamp: new Date()
      });
    });
  });
};

module.exports = initSocket;
