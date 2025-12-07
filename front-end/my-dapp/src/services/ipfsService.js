import { IPFS_GATEWAY, BACKEND_API_URL, ENCRYPTION_KEY } from '../utils/constants';
import { decryptMetadata, isEncrypted } from './decryptionService.js';
import { encryptMetadata } from './encryptionService.js';

/**
 * Check if backend server is available
 * @returns {Promise<boolean>} True if backend is available
 */
/**
 * Check if backend server is available
 * @returns {Promise<boolean>} True if backend is available
 */
export const checkBackendHealth = async () => {
  try {
    // Remove /api from URL and add /api/health
    const baseUrl = BACKEND_API_URL.replace('/api', '');
    const healthUrl = `${baseUrl}/api/health`;
    
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const response = await fetch(healthUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
};

/**
 * Upload file to IPFS via Pinata backend
 * @param {File} file - File to upload
 * @returns {Promise<string>} IPFS CID
 */
export const uploadFileToIPFS = async (file) => {
  try {
    console.log(`Uploading file to IPFS: ${file.name}`);
    
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${BACKEND_API_URL}/upload-diploma`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || `HTTP ${response.status}: Failed to upload file to IPFS`;
      
      // Check if it's a network error
      if (!response.status) {
        throw new Error('Failed to connect to backend server. Please ensure the backend is running on http://localhost:3001');
      }
      
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    console.log(`✅ File uploaded to IPFS: ${data.cid}`);
    return data.cid;
  } catch (error) {
    console.error('Error uploading file to IPFS:', error);
    
    // Provide more helpful error messages
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('Cannot connect to backend server. Please ensure:\n1. Backend server is running on http://localhost:3001\n2. Check backend/.env file has PINATA_API_KEY and PINATA_SECRET_KEY\n3. Check browser console for CORS errors');
    }
    
    throw error;
  }
};

/**
 * Upload JSON metadata to IPFS
 * @param {Object} metadata - Metadata object
 * @returns {Promise<string>} IPFS CID
 */
export const uploadMetadataToIPFS = async (metadata) => {
  try {
    console.log('Uploading metadata to IPFS:', metadata.name);
    
    // Check if encryption key is available
    if (!ENCRYPTION_KEY) {
      throw new Error('ENCRYPTION_KEY is not set. Please set REACT_APP_ENCRYPTION_KEY environment variable.');
    }
    
    // Encrypt metadata before sending (end-to-end encryption)
    console.log('🔒 Encrypting metadata on client before upload...');
    const encryptedData = await encryptMetadata(metadata, ENCRYPTION_KEY);
    
    // Prepare encrypted payload
    const encryptedPayload = {
      encrypted: true,
      data: encryptedData,
    };
    
    const response = await fetch(`${BACKEND_API_URL}/upload-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(encryptedPayload),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || `HTTP ${response.status}: Failed to upload metadata to IPFS`;
      
      // Check if it's a network error
      if (!response.status) {
        throw new Error('Failed to connect to backend server. Please ensure the backend is running on http://localhost:3001');
      }
      
      throw new Error(errorMessage);
    }
    
    const data = await response.json();
    console.log(`✅ Metadata uploaded to IPFS: ${data.cid}`);
    return data.cid;
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error);
    
    // Provide more helpful error messages
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('Cannot connect to backend server. Please ensure:\n1. Backend server is running on http://localhost:3001\n2. Check backend/.env file has PINATA_API_KEY and PINATA_SECRET_KEY\n3. Check browser console for CORS errors');
    }
    
    throw error;
  }
};

/**
 * Fetch data from IPFS
 * @param {string} cid - IPFS CID
 * @returns {Promise<any>} Data from IPFS (decrypted if encrypted)
 */
export const fetchFromIPFS = async (cid) => {
  try {
    // Remove ipfs:// prefix if present
    const cleanCid = cid.replace('ipfs://', '');
    const url = `${IPFS_GATEWAY}${cleanCid}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
    }
    
    // Try to parse as JSON, otherwise return as text
    const contentType = response.headers.get('content-type');
    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
      // Try to parse as JSON if it's a string
      try {
        data = JSON.parse(data);
      } catch {
        // Not JSON, return as text
        return data;
      }
    }
    
    // Check if data is encrypted and decrypt if needed
    if (isEncrypted(data)) {
      if (!ENCRYPTION_KEY) {
        console.warn('⚠️ Encrypted metadata detected but ENCRYPTION_KEY is not set');
        throw new Error('Metadata is encrypted but decryption key is not available. Please set REACT_APP_ENCRYPTION_KEY environment variable.');
      }
      
      try {
        console.log('🔓 Decrypting metadata from IPFS...');
        if (!ENCRYPTION_KEY) {
          throw new Error('ENCRYPTION_KEY is not set. Please set REACT_APP_ENCRYPTION_KEY environment variable.');
        }
        // Log key info for debugging (without exposing the full key)
        if (process.env.NODE_ENV === 'development') {
          console.log(`🔑 Using encryption key (length: ${ENCRYPTION_KEY.length})`);
        }
        const decrypted = await decryptMetadata(data.data, ENCRYPTION_KEY);
        console.log('✅ Metadata decrypted successfully');
        return decrypted;
      } catch (decryptError) {
        console.error('❌ Failed to decrypt metadata:', decryptError);
        // Provide additional diagnostic info
        if (process.env.NODE_ENV === 'development') {
          console.error('🔍 Diagnostic info:');
          console.error(`   - Encryption key present: ${!!ENCRYPTION_KEY}`);
          console.error(`   - Encryption key length: ${ENCRYPTION_KEY ? ENCRYPTION_KEY.length : 0}`);
          console.error(`   - Encrypted data length: ${data.data ? data.data.length : 0}`);
          console.error('');
          console.error('💡 Troubleshooting steps:');
          console.error('   1. Verify REACT_APP_ENCRYPTION_KEY in .env matches backend ENCRYPTION_KEY');
          console.error('   2. Check for extra spaces, quotes, or newlines in the key');
          console.error('   3. Restart dev server after changing .env file');
          console.error('   4. If data was encrypted before Dec 7, 2025, it may need re-encryption');
          console.error('   5. Try encrypting new test data to verify current setup works');
        }
        throw new Error(`Failed to decrypt metadata: ${decryptError.message}`);
      }
    }
    
    // Return unencrypted data as-is
    return data;
  } catch (error) {
    console.error('Error fetching from IPFS:', error);
    throw error;
  }
};

/**
 * Get IPFS URL for display
 * @param {string} cid - IPFS CID
 * @returns {string} Full IPFS gateway URL
 */
export const getIpfsUrl = (cid) => {
  if (!cid) return '';
  const cleanCid = cid.replace('ipfs://', '');
  return `${IPFS_GATEWAY}${cleanCid}`;
};

