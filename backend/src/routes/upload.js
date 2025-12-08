const express = require('express');
const multer = require('multer');
const { uploadFile, uploadJSON } = require('../services/pinataService');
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
  try {
    const file = req.file;
    const sanitizedFileName = sanitizeFileName(file.originalname);

    console.log(`📤 Uploading diploma file: ${sanitizedFileName} (${file.size} bytes)`);

    // Upload to IPFS via Pinata
    const result = await uploadFile(file, sanitizedFileName);

    res.json({
      success: true,
      cid: result.cid,
      fileName: sanitizedFileName,
      fileSize: file.size,
      mimeType: file.mimetype,
      timestamp: result.timestamp,
      ipfsUrl: `ipfs://${result.cid}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.cid}`,
    });
  } catch (error) {
    console.error('Error in upload-diploma route:', error);
    next(error);
  }
});

/**
 * POST /api/upload-metadata
 * Upload diploma metadata JSON to IPFS
 */
router.post('/upload-metadata', metadataLimiter, express.json(), validateMetadata, async (req, res, next) => {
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
      cid: result.cid,
      timestamp: result.timestamp,
      ipfsUrl: `ipfs://${result.cid}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.cid}`,
    });
  } catch (error) {
    console.error('Error in upload-metadata route:', error);
    next(error);
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

