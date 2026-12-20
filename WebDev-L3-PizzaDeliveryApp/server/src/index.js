require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./config/seed');
const { startInventoryCron } = require('./jobs/inventoryCron');

const authRoutes = require('./routes/authRoutes');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: [clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);

// Socket.IO JWT room assignment for real-time order status & admin alerts
io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) {
    socket.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'forno_vivo_dev_secret');
    socket.user = decoded;
  } catch {
    socket.user = null;
  }
  next();
});

io.on('connection', (socket) => {
  if (socket.user) {
    if (socket.user.role === 'admin') {
      socket.join('admins');
    } else {
      socket.join(`user:${socket.user.id}`);
    }
  }
});

app.use(
  cors({
    origin: [clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Forno Vivo Pizza Delivery API',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Serve built React client in production if present
const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Server Error]', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await connectDB();
    await seedDatabase();
    startInventoryCron(io);

    server.listen(PORT, () => {
      console.log(`[Server] Forno Vivo API & Socket.IO listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  }
}

process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

start();
