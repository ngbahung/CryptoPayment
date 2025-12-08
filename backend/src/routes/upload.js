const express = require('express');
const multer = require('multer');
const { uploadFile, uploadJSON, testAuthentication } = require('../services/pinataService');
const { validateFileUpload, validateMetadata, sanitizeFileName } = require('../middleware/validation');
const { uploadLimiter, metadataLimiter } = require('../middleware/rateLimiter');
const { config } = require('../config/config');

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.maxFileSize,
  },
  fileFilter: (req, file, cb) => {
    // Check mime type
    if (config.allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed types: ${config.allowedMimeTypes.join(', ')}`), false);
    }
  },
});

/**
 * POST /api/upload-diploma
 * Upload diploma file (PDF/image) to IPFS
 */
router.post('/upload-diploma', uploadLimiter, upload.single('file'), validateFileUpload, async (req, res, next) => {
  const startTime = Date.now();
  try {
    const file = req.file;
    const sanitizedFileName = sanitizeFileName(file.originalname);

    console.log(`📤 [${req.id}] Uploading diploma file: ${sanitizedFileName} (${(file.size / 1024).toFixed(2)} KB)`);

    // Upload to IPFS via Pinata
    const result = await uploadFile(file, sanitizedFileName);

    const duration = Date.now() - startTime;
    console.log(`✅ [${req.id}] Upload completed in ${duration}ms`);

    res.json({
      success: true,
      requestId: req.id,
      cid: result.cid,
      fileName: sanitizedFileName,
      fileSize: file.size,
      mimeType: file.mimetype,
      timestamp: result.timestamp,
      ipfsUrl: `ipfs://${result.cid}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.cid}`,
      uploadDuration: duration,
    });
  } catch (error) {
    console.error(`❌ [${req.id}] Error in upload-diploma route:`, error);
    next(error);
  }
});

/**
 * POST /api/upload-metadata
 * Upload diploma metadata JSON to IPFS
 */
router.post('/upload-metadata', metadataLimiter, express.json(), validateMetadata, async (req, res, next) => {
  const startTime = Date.now();
  try {
    const metadata = req.body;

    // Log appropriate message based on encryption status
    if (metadata.encrypted === true) {
      console.log(`📤 Uploading encrypted metadata (end-to-end encryption)`);
    } else {
      console.log(`📤 Uploading metadata: ${metadata.name || 'unnamed'}`);
    }

    // Upload metadata to IPFS via Pinata
    const result = await uploadJSON(metadata);

    // Return only CID and related info (not metadata for security)
    res.json({
      success: true,
      requestId: req.id,
      cid: result.cid,
      timestamp: result.timestamp,
      ipfsUrl: `ipfs://${result.cid}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.cid}`,
      uploadDuration: duration,
    });
  } catch (error) {
    console.error(`❌ [${req.id}] Error in upload-metadata route:`, error);
    next(error);
  }
});

/**
 * GET /api/health
 * Enhanced health check endpoint
 */
router.get('/health', async (req, res) => {
  try {
    // Test Pinata connection
    const pinataStatus = await testAuthentication();

    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        unit: 'MB',
      },
      services: {
        pinata: pinataStatus ? 'connected' : 'disconnected',
      },
      version: '1.0.0',
    });
  } catch (error) {
    console.error('❌ Health check failed:', error);
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString(),
    });
  }
});

module.exports = router;

