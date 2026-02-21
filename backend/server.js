const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const dotenv = require('dotenv');
const http = require('http');
const socketIO = require('socket.io');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/config/swagger');
const connectDB = require('./src/config/db');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Make io globally accessible for controllers
global.io = io;

// Middleware
app.use(express.json({ limit: '50mb' })); // Increased limit for file uploads
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

// Swagger API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Database Connection
connectDB();

// Routes
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/users', require('./src/routes/userRoutes'));
app.use('/api/products', require('./src/routes/productRoutes'));
app.use('/api/orders', require('./src/routes/orderRoutes'));
app.use('/api/wallet', require('./src/routes/walletRoutes'));
app.use('/api/pricing', require('./src/routes/pricingRoutes'));
app.use('/api/rfq', require('./src/routes/rfqRoutes'));
app.use('/api/shipments', require('./src/routes/shipmentRoutes'));
app.use('/api/contracts', require('./src/routes/contractRoutes'));
app.use('/api/analytics', require('./src/routes/analyticsRoutes'));
app.use('/api/messages', require('./src/routes/messageRoutes'));
app.use('/api/disputes', require('./src/routes/disputeRoutes'));
app.use('/api/audit-logs', require('./src/routes/auditLogRoutes'));
app.use('/api/anomalies', require('./src/routes/anomalyRoutes'));
app.use('/api/qc', require('./src/routes/qcRoutes'));
app.use('/api/finops', require('./src/routes/finOpsRoutes'));
app.use('/api/workflows', require('./src/routes/workflowRoutes'));
app.use('/api/compliance', require('./src/routes/complianceRoutes'));
app.use('/api/fx', require('./src/routes/fxRoutes'));
app.use('/api/collaboration', require('./src/routes/collaborationRoutes'));
app.use('/api/sustainability', require('./src/routes/sustainabilityRoutes'));

// New feature routes
app.use('/api/payments', require('./src/routes/paymentRoutes'));
app.use('/api/wishlist', require('./src/routes/wishlistRoutes'));
app.use('/api/shipping', require('./src/routes/shippingRoutes'));
app.use('/api/coupons', require('./src/routes/couponRoutes'));
app.use('/api/chat', require('./src/routes/chatRoutes'));
app.use('/api/support', require('./src/routes/supportRoutes'));
app.use('/api/vendors', require('./src/routes/vendorRoutes'));
app.use('/api/crm', require('./src/routes/crmRoutes'));
app.use('/api/security', require('./src/routes/securityRoutes'));
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/webhooks', require('./src/routes/webhookRoutes'));
app.use('/api/import-export', require('./src/routes/importExportRoutes'));
app.use('/api/documents', require('./src/routes/documentRoutes'));

// SEO routes
const { generateSitemap, generateRobotsTxt } = require('./src/utils/seoUtils');
const Product = require('./src/models/Product');

app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const sitemap = await generateSitemap(Product, baseUrl);
    res.header('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (error) {
    console.error('Sitemap generation error:', error);
    res.status(500).send('Error generating sitemap');
  }
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const robotsTxt = generateRobotsTxt(baseUrl);
  res.header('Content-Type', 'text/plain');
  res.send(robotsTxt);
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Join user-specific room
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined their room`);
  });

  // Typing indicator
  socket.on('typing', (data) => {
    socket.to(`user_${data.receiverId}`).emit('user_typing', {
      senderId: data.senderId,
      thread: data.thread
    });
  });

  // Stop typing indicator
  socket.on('stop_typing', (data) => {
    socket.to(`user_${data.receiverId}`).emit('user_stop_typing', {
      senderId: data.senderId,
      thread: data.thread
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

app.get('/', (req, res) => {
  res.send('Senel Express API is running...');
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
});
