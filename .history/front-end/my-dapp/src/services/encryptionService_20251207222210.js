/**
 * Encryption service for frontend
 * Uses Web Crypto API for AES-256-GCM encryption
 * Compatible with backend encryption format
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
    ['encrypt']
  );

  return key;
};

/**
 * Encrypt JSON metadata
 * @param {Object} metadata - Metadata object to encrypt
 * @param {string} encryptionKey - Encryption key (from env or config)
 * @returns {Promise<string>} Encrypted data as base64 string
 */
export const encryptMetadata = async (metadata, encryptionKey) => {
  try {
    if (!encryptionKey) {
      throw new Error('Encryption key is required');
    }

    // Convert metadata to JSON string
    const plaintext = JSON.stringify(metadata);

    // Generate random salt and IV
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // Derive key from encryption key and salt
    const key = await deriveKey(encryptionKey, salt);

    // Encrypt
    const encrypted = await crypto.subtle.encrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH * 8, // tag length in bits
      },
      key,
      new TextEncoder().encode(plaintext)
    );

    // Extract tag from encrypted data (last TAG_LENGTH bytes)
    const encryptedArray = new Uint8Array(encrypted);
    const tag = encryptedArray.slice(-TAG_LENGTH);
    const encryptedData = encryptedArray.slice(0, -TAG_LENGTH);

    // Combine salt + iv + tag + encrypted data
    const combined = new Uint8Array(
      SALT_LENGTH + IV_LENGTH + TAG_LENGTH + encryptedData.length
    );
    combined.set(salt, 0);
    combined.set(iv, SALT_LENGTH);
    combined.set(tag, SALT_LENGTH + IV_LENGTH);
    combined.set(encryptedData, SALT_LENGTH + IV_LENGTH + TAG_LENGTH);

    // Convert to base64 string
    const base64 = btoa(String.fromCharCode(...combined));
    return base64;
  } catch (error) {
    console.error('❌ Error encrypting metadata:', error);
    throw new Error(`Encryption failed: ${error.message}`);
  }
};
