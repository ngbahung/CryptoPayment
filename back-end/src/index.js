const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const { v4: uuidv4 } = require('uuid');
const { config, validateConfig } = require('./config/config');
const { testAuthentication } = require('./services/pinataService');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const uploadRoutes = require('./routes/upload');
const { requestTimeout } = require('./middleware/timeout'); // Added timeout middleware

// Validate configuration before starting
validateConfig();

// Initialize Express app
const app = express();

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // Disable CSP for API
}));

// Compression middleware
app.use(compression());

// Request ID middleware (for tracking)
app.use((req, res, next) => {
  req.id = uuidv4();
  res.setHeader('X-Request-ID', req.id);
  next();
});

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl requests, or internal health checks)
    if (!origin) {
      console.log('✅ Request allowed: No origin header (internal/health check)');
      return callback(null, true);
    }

    // Log the origin for debugging
    console.log(`🔍 Checking origin: ${origin}`);
    console.log(`📋 Allowed origins: ${config.allowedOrigins.join(', ')}`);

    if (config.allowedOrigins.includes(origin) || config.allowedOrigins.includes('*')) {
      console.log(`✅ Origin allowed: ${origin}`);
      callback(null, true);
    } else {
      console.log(`❌ Origin rejected: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Middleware
app.use(cors(corsOptions));
app.use(morgan('combined')); // HTTP request logging
app.use(express.json({ limit: '1mb' })); // JSON body parser
app.use(express.urlencoded({ extended: true, limit: '1mb' })); // URL-encoded body parser

// Request logging middleware
app.use((req, res, next) => {
  console.log(`📨 [${req.id}] ${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Response time tracking
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 5000) { // Log slow requests
      console.warn(`⚠️ [${req.id}] Slow request: ${req.method} ${req.path} took ${duration}ms`);
    }
  });
  next();
});

// Request timeout middleware
app.use(requestTimeout);

// Mount routes
app.use('/api', uploadRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Diploma DApp - IPFS Upload API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      uploadDiploma: 'POST /api/upload-diploma',
      uploadMetadata: 'POST /api/upload-metadata',
    },
    documentation: 'See README.md for detailed API documentation',
  });
});

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Test Pinata authentication before starting server
    console.log('\n🔐 Testing Pinata authentication...');
    const isAuthenticated = await testAuthentication();

    if (!isAuthenticated) {
      console.error('❌ Failed to authenticate with Pinata. Please check your API keys.');
      process.exit(1);
    }

    // Start listening
    const server = app.listen(config.port, '0.0.0.0', () => {
      console.log('\n========================================');
      console.log('🚀 Diploma DApp IPFS API Server');
      console.log('========================================');
      console.log(`📡 Environment: ${config.nodeEnv}`);
      console.log(`🌐 Server running on port ${config.port}`);
      console.log(`🔗 Allowed origins: ${config.allowedOrigins.join(', ')}`);
      console.log(`📦 Max file size: ${config.maxFileSize / (1024 * 1024)}MB`);
      console.log(`⏱️  Rate limit: ${config.rateLimit.max} requests per ${config.rateLimit.windowMs / 60000} minutes`);
      console.log('========================================\n');
      console.log('Available endpoints:');
      console.log('  GET  / - API information');
      console.log('  GET  /api/health - Health check');
      console.log('  POST /api/upload-diploma - Upload diploma file');
      console.log('  POST /api/upload-metadata - Upload metadata JSON');
      console.log('\n✅ Server is ready to accept requests\n');
    });

    // Handle port already in use error
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`\n❌ Port ${config.port} is already in use!`);
        console.error(`\n💡 Để giải quyết:`);
        console.error(`   1. Dừng process đang dùng port ${config.port}:`);
        console.error(`      Windows: netstat -ano | findstr :${config.port}`);
        console.error(`      Sau đó: taskkill /PID <PID> /F`);
        console.error(`   2. Hoặc đổi port trong file backend/.env: PORT=<port_mới>\n`);
        process.exit(1);
      } else {
        throw error;
      }
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nSIGINT signal received: closing HTTP server');
  process.exit(0);
});

// Start the server
startServer();

