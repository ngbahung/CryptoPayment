const pinataSDK = require('@pinata/sdk');
const { config } = require('../config/config');
const { encryptMetadata } = require('./encryptionService');
const fs = require('fs');
const path = require('path');

// Initialize Pinata client
const pinata = new pinataSDK(config.pinata.apiKey, config.pinata.secretKey);

/**
 * Test Pinata authentication
 * @returns {Promise<boolean>} True if authentication is successful
 */
const testAuthentication = async () => {
  try {
    const result = await pinata.testAuthentication();
    console.log('✅ Pinata authentication successful:', result.authenticated);
    return true;
  } catch (error) {
    console.error('❌ Pinata authentication failed:', error.message);
    return false;
  }
};

/**
 * Upload file to IPFS via Pinata
 * @param {Object} file - Multer file object
 * @param {string} fileName - Original file name
 * @returns {Promise<Object>} Result with CID
 */
const uploadFile = async (file, fileName) => {
  try {
    // Create readable stream from buffer
    const readableStreamForFile = require('stream').Readable.from(file.buffer);

    const options = {
      pinataMetadata: {
        name: fileName,
        keyvalues: {
          type: 'diploma-file',
          uploadedAt: new Date().toISOString(),
        },
      },
      pinataOptions: {
        cidVersion: 0,
      },
    };

    const result = await pinata.pinFileToIPFS(readableStreamForFile, options);

    console.log(`✅ File uploaded to IPFS: ${result.IpfsHash}`);

    return {
      success: true,
      cid: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp,
    };
  } catch (error) {
    console.error('❌ Error uploading file to IPFS:', error);
    throw new Error(`Failed to upload file to IPFS: ${error.message}`);
  }
};

/**
 * Upload JSON metadata to IPFS via Pinata
 * @param {Object} metadata - JSON metadata object (may be pre-encrypted from client)
 * @returns {Promise<Object>} Result with CID
 */
const uploadJSON = async (metadata) => {
  try {
    let dataToUpload = metadata;
    let isEncrypted = false;

    // Check if metadata is already encrypted by client (end-to-end encryption)
    if (metadata.encrypted === true && typeof metadata.data === 'string') {
      // Client has already encrypted the data, upload directly
      dataToUpload = metadata;
      isEncrypted = true;
      console.log('🔒 Received pre-encrypted metadata from client (end-to-end encryption)');
    } else {
      // Legacy mode: encrypt on server if encryption is enabled
      if (config.encryption.enabled && config.encryption.key) {
        try {
          const encryptedData = encryptMetadata(metadata, config.encryption.key);
          dataToUpload = {
            encrypted: true,
            data: encryptedData,
          };
          isEncrypted = true;
          console.log('🔒 Encrypting metadata on server (legacy mode)');
        } catch (encryptionError) {
          console.warn('⚠️ Encryption failed, uploading unencrypted metadata:', encryptionError.message);
          // Continue with unencrypted data if encryption fails
        }
      } else {
        console.log('ℹ️ Metadata encryption is disabled or key not configured');
      }
    }

    const options = {
      pinataMetadata: {
        name: `diploma-metadata-${Date.now()}.json`,
        keyvalues: {
          type: 'diploma-metadata',
          uploadedAt: new Date().toISOString(),
          encrypted: isEncrypted ? 'true' : 'false',
        },
      },
      pinataOptions: {
        cidVersion: 0,
      },
    };

    const result = await pinata.pinJSONToIPFS(dataToUpload, options);

    console.log(`✅ Metadata uploaded to IPFS: ${result.IpfsHash}`);

    return {
      success: true,
      cid: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp,
    };
  } catch (error) {
    console.error('❌ Error uploading metadata to IPFS:', error);
    throw new Error(`Failed to upload metadata to IPFS: ${error.message}`);
  }
};

/**
 * Unpin content from IPFS (optional cleanup)
 * @param {string} cid - IPFS CID to unpin
 * @returns {Promise<boolean>} True if successful
 */
const unpinContent = async (cid) => {
  try {
    await pinata.unpin(cid);
    console.log(`✅ Unpinned content: ${cid}`);
    return true;
  } catch (error) {
    console.error('❌ Error unpinning content:', error);
    throw new Error(`Failed to unpin content: ${error.message}`);
  }
};

/**
 * Get pinned content list (for debugging)
 * @returns {Promise<Object>} List of pinned content
 */
const getPinnedList = async () => {
  try {
    const result = await pinata.pinList({
      status: 'pinned',
      pageLimit: 10,
    });
    return result;
  } catch (error) {
    console.error('❌ Error getting pinned list:', error);
    throw new Error(`Failed to get pinned list: ${error.message}`);
  }
};

module.exports = {
  testAuthentication,
  uploadFile,
  uploadJSON,
  unpinContent,
  getPinnedList,
};

