/**
 * Decryption service for frontend
 * Uses Web Crypto API for AES-256-GCM decryption
 */

const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 16; // 16 bytes for AES
const SALT_LENGTH = 64; // 64 bytes for key derivation
const TAG_LENGTH = 16; // 16 bytes for GCM authentication tag
const KEY_LENGTH = 32; // 32 bytes for AES-256
const ITERATIONS = 100000; // PBKDF2 iterations

/**
 * Derive encryption key from password using PBKDF2
 * @param {string} password - Password/encryption key
 * @param {Uint8Array} salt - Salt for key derivation
 * @returns {Promise<CryptoKey>} Derived key
 */
const deriveKey = async (password, salt) => {
  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  // Derive key using PBKDF2
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH * 8 }, // length in bits
    false,
    ['decrypt']
  );

  return key;
};

/**
 * Decrypt metadata
 * @param {string} encryptedData - Encrypted data as base64 string
 * @param {string} encryptionKey - Encryption key (from env or config)
 * @returns {Promise<Object>} Decrypted metadata object
 */
export const decryptMetadata = async (encryptedData, encryptionKey) => {
  try {
    if (!encryptionKey) {
      throw new Error('Encryption key is required');
    }

    if (!encryptedData || typeof encryptedData !== 'string') {
      throw new Error('Invalid encrypted data');
    }

    // Decode base64
    const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));

    // Extract components
    const salt = combined.slice(0, SALT_LENGTH);
    const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const tag = combined.slice(
      SALT_LENGTH + IV_LENGTH,
      SALT_LENGTH + IV_LENGTH + TAG_LENGTH
    );
    const encrypted = combined.slice(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);

    // Derive key from encryption key and salt
    const key = await deriveKey(encryptionKey, salt);

    // Combine encrypted data and tag for decryption
    const encryptedWithTag = new Uint8Array(encrypted.length + TAG_LENGTH);
    encryptedWithTag.set(encrypted);
    encryptedWithTag.set(tag, encrypted.length);

    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH * 8, // tag length in bits
      },
      key,
      encryptedWithTag
    );

    // Convert to string and parse JSON
    const decryptedText = new TextDecoder().decode(decrypted);
    return JSON.parse(decryptedText);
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
export const isEncrypted = (data) => {
  return data && typeof data === 'object' && data.encrypted === true && typeof data.data === 'string';
};
