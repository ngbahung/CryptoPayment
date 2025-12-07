require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

const config = {
  // Environment
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,

  // Pinata API credentials
  pinata: {
    apiKey: process.env.PINATA_API_KEY,
    secretKey: process.env.PINATA_SECRET_KEY,
  },

  // Encryption configuration
  encryption: {
    key: process.env.ENCRYPTION_KEY || process.env.METADATA_ENCRYPTION_KEY,
    enabled: process.env.ENABLE_METADATA_ENCRYPTION !== 'false', // Default to true
  },

  // Server configuration
  port: parseInt(process.env.PORT) || 3001,

  // CORS configuration
  allowedOrigins: process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : ['http://localhost:3000'],

  // File upload configuration
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default

  // Rate limiting configuration
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: isProduction ? 100 : 200, // Stricter in production
  },

  // Allowed file types
  allowedMimeTypes: [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
  ],
};

// Validate required configuration
const validateConfig = () => {
  const errors = [];

  if (!config.pinata.apiKey) {
    errors.push('PINATA_API_KEY is required');
  }

  if (!config.pinata.secretKey) {
    errors.push('PINATA_SECRET_KEY is required');
  }

  if (errors.length > 0) {
    console.error('Configuration errors:');
    errors.forEach(error => console.error(`  - ${error}`));
    console.error('\nPlease check your .env file and ensure all required variables are set.');
    console.error('See env.example for reference.\n');
    process.exit(1);
  }
};

module.exports = { config, validateConfig };

