
const { config } = require('../config/config');

/**
 * Request timeout middleware
 * Prevents requests from hanging indefinitely
 */
const requestTimeout = (req, res, next) => {
  // Set timeout for the request
  req.setTimeout(config.requestTimeout, () => {
    console.error(`⏰ [${req.id}] Request timeout: ${req.method} ${req.path}`);
    
    if (!res.headersSent) {
      res.status(504).json({
        success: false,
        error: 'Request timeout. The operation took too long to complete.',
        requestId: req.id,
      });
    }
  });

  // Set timeout for the response
  res.setTimeout(config.requestTimeout, () => {
    console.error(`⏰ [${req.id}] Response timeout: ${req.method} ${req.path}`);
  });

  next();
};

module.exports = { requestTimeout };