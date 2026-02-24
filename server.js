require('dotenv').config({ path: '.env.local' });
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Track online users: socketId -> { username, userId }
const onlineUsers = new Map();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(server, {
    path: '/api/socket',
    addTrailingSlash: false,
    cors: { origin: '*' },
  });

  io.on('connection', (socket) => {
    socket.on('register', ({ username, userId }) => {
      onlineUsers.set(socket.id, { username, userId });
      socket.broadcast.emit('user_online', { username, userId, socketId: socket.id });
      socket.emit('online_list', Array.from(onlineUsers.entries()).map(([id, u]) => ({ socketId: id, ...u })));
    });

    socket.on('join_room', (roomId) => {
      socket.join(roomId);
      const user = onlineUsers.get(socket.id);
      if (user) {
        socket.to(roomId).emit('user_joined_room', { roomId, ...user });
      }
    });

    socket.on('leave_room', (roomId) => {
      socket.leave(roomId);
      const user = onlineUsers.get(socket.id);
      if (user) {
        socket.to(roomId).emit('user_left_room', { roomId, ...user });
      }
    });

    socket.on('send_message', (payload) => {
      socket.to(payload.roomId).emit('new_message', payload);
    });

    socket.on('typing_start', ({ roomId, username }) => {
      socket.to(roomId).emit('user_typing', { roomId, username });
    });

    socket.on('typing_stop', ({ roomId, username }) => {
      socket.to(roomId).emit('user_stop_typing', { roomId, username });
    });

    socket.on('disconnect', () => {
      const user = onlineUsers.get(socket.id);
      onlineUsers.delete(socket.id);
      if (user) {
        socket.broadcast.emit('user_offline', { ...user, socketId: socket.id });
      }
    });
  });

  server
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
      console.log(`> Socket.io attached at /api/socket`);
    });
});
