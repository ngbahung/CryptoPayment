const { config } = require('../config/config');

/**
 * Validate file upload
 * Checks file size and mime type
 */
const validateFileUpload = (req, res, next) => {
  try {
    // Check if file exists
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    const file = req.file;

    // Check file size
    if (file.size > config.maxFileSize) {
      return res.status(400).json({
        success: false,
        error: `File size exceeds maximum limit of ${config.maxFileSize / (1024 * 1024)}MB`,
      });
    }

    // Check mime type
    if (!config.allowedMimeTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        error: `Invalid file type. Allowed types: ${config.allowedMimeTypes.join(', ')}`,
      });
    }

    // File is valid, proceed
    next();
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({
      success: false,
      error: 'File validation failed',
    });
  }
};

/**
 * Validate JSON metadata upload
 * Checks required fields and data structure
 */
const validateMetadata = (req, res, next) => {
  try {
    const metadata = req.body;

    // Check if metadata exists
    if (!metadata || Object.keys(metadata).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No metadata provided',
      });
    }

    // Validate required fields based on diploma metadata structure
    const requiredFields = ['name', 'description'];
    const missingFields = requiredFields.filter(field => !metadata[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`,
      });
    }

    // Check if attributes exist and is an array
    if (metadata.attributes && !Array.isArray(metadata.attributes)) {
      return res.status(400).json({
        success: false,
        error: 'Attributes must be an array',
      });
    }

    // Metadata is valid, proceed
    next();
  } catch (error) {
    console.error('Metadata validation error:', error);
    res.status(500).json({
      success: false,
      error: 'Metadata validation failed',
    });
  }
};

/**
 * Sanitize file name
 * Remove potentially dangerous characters
 */
const sanitizeFileName = (fileName) => {
  return fileName
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 255);
};

module.exports = {
  validateFileUpload,
  validateMetadata,
  sanitizeFileName,
};

