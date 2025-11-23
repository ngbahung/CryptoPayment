const rateLimit = require('express-rate-limit');
const { config } = require('../config/config');

/**
 * Rate limiter for upload endpoints
 * Prevents abuse by limiting requests per IP address
 */
const uploadLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    error: 'Too many upload requests from this IP, please try again later.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    console.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      success: false,
      error: 'Too many upload requests from this IP, please try again later.',
    });
  },
});

/**
 * Stricter rate limiter for metadata uploads
 * Metadata uploads are typically smaller and faster
 */
const metadataLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max * 2, // Allow more metadata uploads
  message: {
    success: false,
    error: 'Too many metadata upload requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  uploadLimiter,
  metadataLimiter,
};

