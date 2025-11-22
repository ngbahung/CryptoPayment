import { IPFS_GATEWAY } from '../utils/constants';

/**
 * Upload file to IPFS via Pinata
 * Note: This is a placeholder. In production, you would either:
 * 1. Use a backend API to handle Pinata uploads
 * 2. Use Pinata's client-side SDK with API keys (not recommended for security)
 * 
 * @param {File} file - File to upload
 * @returns {Promise<string>} IPFS CID
 */
export const uploadFileToIPFS = async (file) => {
  try {
    // For demo purposes, we'll return a mock CID
    // In production, implement actual IPFS upload via backend
    console.warn('IPFS upload not implemented. Using mock CID.');
    
    // Mock implementation - replace with actual backend call
    const formData = new FormData();
    formData.append('file', file);
    
    // Uncomment when backend is ready:
    /*
    const response = await fetch(`${BACKEND_API_URL}/upload-diploma`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('Failed to upload file to IPFS');
    }
    
    const data = await response.json();
    return data.cid;
    */
    
    // Mock CID for testing
    return 'QmTest' + Math.random().toString(36).substring(7);
  } catch (error) {
    console.error('Error uploading file to IPFS:', error);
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
    // For demo purposes, we'll return a mock CID
    // In production, implement actual IPFS upload via backend
    console.warn('IPFS metadata upload not implemented. Using mock CID.');
    
    // Uncomment when backend is ready:
    /*
    const response = await fetch(`${BACKEND_API_URL}/upload-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });
    
    if (!response.ok) {
      throw new Error('Failed to upload metadata to IPFS');
    }
    
    const data = await response.json();
    return data.cid;
    */
    
    // Mock CID for testing
    return 'QmMeta' + Math.random().toString(36).substring(7);
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error);
    throw error;
  }
};

/**
 * Fetch data from IPFS
 * @param {string} cid - IPFS CID
 * @returns {Promise<any>} Data from IPFS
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
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    
    return await response.text();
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

