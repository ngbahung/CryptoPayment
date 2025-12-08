const crypto = require('crypto');

// Encryption algorithm
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 16 bytes for AES
const SALT_LENGTH = 64; // 64 bytes for key derivation
const TAG_LENGTH = 16; // 16 bytes for GCM authentication tag
const KEY_LENGTH = 32; // 32 bytes for AES-256

/**
 * Derive encryption key from password using PBKDF2
 * @param {string} password - Password/encryption key
 * @param {Buffer} salt - Salt for key derivation
 * @returns {Buffer} Derived key
 */
const deriveKey = (password, salt) => {
  return crypto.pbkdf2Sync(password, salt, 100000, KEY_LENGTH, 'sha256');
};

/**
 * Encrypt JSON metadata
 * @param {Object} metadata - Metadata object to encrypt
 * @param {string} encryptionKey - Encryption key (from env)
 * @returns {string} Encrypted data as base64 string
 */
const encryptMetadata = (metadata, encryptionKey) => {
  try {
    if (!encryptionKey) {
      throw new Error('Encryption key is required');
    }

    // Convert metadata to JSON string
    const plaintext = JSON.stringify(metadata);

    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);

    // Derive key from encryption key and salt
    const key = deriveKey(encryptionKey, salt);

    // Create cipher
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    // Encrypt to raw bytes (not base64) to match frontend format
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);

    // Get authentication tag
    const tag = cipher.getAuthTag();

    // Combine salt + iv + tag + encrypted data (all as raw bytes)
    const combined = Buffer.concat([
      salt,
      iv,
      tag,
      encrypted,
    ]);

    // Return as base64 string
    return combined.toString('base64');
  } catch (error) {
    console.error('❌ Error encrypting metadata:', error);
    throw new Error(`Encryption failed: ${error.message}`);
  }
};

/**
 * Decrypt metadata
 * @param {string} encryptedData - Encrypted data as base64 string
 * @param {string} encryptionKey - Encryption key (from env)
 * @returns {Object} Decrypted metadata object
 */
const decryptMetadata = (encryptedData, encryptionKey) => {
  try {
    if (!encryptionKey) {
      throw new Error('Encryption key is required');
    }

    if (!encryptedData || typeof encryptedData !== 'string') {
      throw new Error('Invalid encrypted data');
    }

    // Decode base64
    const combined = Buffer.from(encryptedData, 'base64');

    // Extract components
    const salt = combined.slice(0, SALT_LENGTH);
    const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const tag = combined.slice(
      SALT_LENGTH + IV_LENGTH,
      SALT_LENGTH + IV_LENGTH + TAG_LENGTH
    );
    const encrypted = combined.slice(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);

    // Derive key from encryption key and salt
    const key = deriveKey(encryptionKey, salt);

    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);

    // Decrypt
    let decrypted = decipher.update(encrypted, null, 'utf8');
    decrypted += decipher.final('utf8');

    // Parse JSON and return
    return JSON.parse(decrypted);
  } catch (error) {
    console.error('❌ Error decrypting metadata:', error);
    throw new Error(`Decryption failed: ${error.message}`);
  }
};

/**
 * Check if data is encrypted (has encrypted flag)
 * @param {Object} data - Data object from IPFS
 * @returns {boolean} True if data is encrypted
 */
const isEncrypted = (data) => {
  return data && typeof data === 'object' && data.encrypted === true && typeof data.data === 'string';
};

module.exports = {
  encryptMetadata,
  decryptMetadata,
  isEncrypted,
};
