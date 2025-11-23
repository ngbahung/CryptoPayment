import { IPFS_GATEWAY, BACKEND_API_URL } from '../utils/constants';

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
      throw new Error(errorData.error || 'Failed to upload file to IPFS');
    }
    
    const data = await response.json();
    console.log(`✅ File uploaded to IPFS: ${data.cid}`);
    return data.cid;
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
    console.log('Uploading metadata to IPFS:', metadata.name);
    
    const response = await fetch(`${BACKEND_API_URL}/upload-metadata`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to upload metadata to IPFS');
    }
    
    const data = await response.json();
    console.log(`✅ Metadata uploaded to IPFS: ${data.cid}`);
    return data.cid;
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

