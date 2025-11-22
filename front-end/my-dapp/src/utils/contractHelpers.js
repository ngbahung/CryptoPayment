import { ethers } from 'ethers';
import EDUTokenArtifact from '../contracts/EDUToken.json';
import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';

/**
 * Get EDU Token contract instance
 * @param {ethers.Signer} signer - Ethers signer
 * @returns {ethers.Contract} EDU Token contract
 */
export const getEDUTokenContract = (signer) => {
  if (!EDUTokenArtifact.address) {
    throw new Error('EDU Token address not configured');
  }
  return new ethers.Contract(EDUTokenArtifact.address, EDUTokenArtifact.abi, signer);
};

/**
 * Get DiplomaManager contract instance
 * @param {ethers.Signer} signer - Ethers signer
 * @returns {ethers.Contract} DiplomaManager contract
 */
export const getDiplomaManagerContract = (signer) => {
  if (!DiplomaManagerArtifact.address) {
    throw new Error('DiplomaManager address not configured');
  }
  return new ethers.Contract(DiplomaManagerArtifact.address, DiplomaManagerArtifact.abi, signer);
};

/**
 * Format wallet address for display
 * @param {string} address - Full address
 * @param {number} chars - Number of characters to show on each side
 * @returns {string} Formatted address
 */
export const formatAddress = (address, chars = 4) => {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

/**
 * Format token amount for display
 * @param {string|BigInt} amount - Amount in wei
 * @param {number} decimals - Token decimals
 * @returns {string} Formatted amount
 */
export const formatTokenAmount = (amount, decimals = 18) => {
  try {
    return ethers.formatUnits(amount, decimals);
  } catch (error) {
    console.error('Error formatting token amount:', error);
    return '0';
  }
};

/**
 * Parse token amount from string to wei
 * @param {string} amount - Amount as string
 * @param {number} decimals - Token decimals
 * @returns {BigInt} Amount in wei
 */
export const parseTokenAmount = (amount, decimals = 18) => {
  try {
    return ethers.parseUnits(amount.toString(), decimals);
  } catch (error) {
    console.error('Error parsing token amount:', error);
    return 0n;
  }
};

/**
 * Wait for transaction with user-friendly status
 * @param {Promise} txPromise - Transaction promise
 * @param {Function} onStatus - Callback for status updates
 * @returns {Object} Transaction receipt
 */
export const waitForTransaction = async (txPromise, onStatus) => {
  try {
    onStatus && onStatus('pending', 'Transaction pending...');
    const tx = await txPromise;
    
    onStatus && onStatus('mining', 'Transaction submitted, waiting for confirmation...', tx.hash);
    const receipt = await tx.wait();
    
    onStatus && onStatus('success', 'Transaction confirmed!', receipt.hash);
    return receipt;
  } catch (error) {
    onStatus && onStatus('error', error.message);
    throw error;
  }
};

/**
 * Create diploma metadata object
 * @param {Object} diplomaData - Diploma information
 * @returns {Object} Metadata object
 */
export const createDiplomaMetadata = (diplomaData) => {
  return {
    name: `Diploma #${diplomaData.diplomaId || 'N/A'}`,
    description: `Diploma for ${diplomaData.studentName}`,
    image: diplomaData.imageIpfsUri || '',
    attributes: [
      {
        trait_type: 'Recipient',
        value: diplomaData.studentName,
      },
      {
        trait_type: 'Course',
        value: diplomaData.courseName,
      },
      {
        trait_type: 'Institution',
        value: diplomaData.institution,
      },
      {
        trait_type: 'Issue Date',
        value: diplomaData.issueDate,
      },
      {
        trait_type: 'Diploma ID',
        value: diplomaData.diplomaId,
      },
    ],
  };
};

/**
 * Parse diploma metadata
 * @param {Object} metadata - Raw metadata from IPFS
 * @returns {Object} Parsed diploma data
 */
export const parseDiplomaMetadata = (metadata) => {
  if (!metadata || !metadata.attributes) {
    return null;
  }

  const getAttribute = (traitType) => {
    const attr = metadata.attributes.find((a) => a.trait_type === traitType);
    return attr ? attr.value : '';
  };

  return {
    name: metadata.name,
    description: metadata.description,
    image: metadata.image,
    studentName: getAttribute('Recipient'),
    courseName: getAttribute('Course'),
    institution: getAttribute('Institution'),
    issueDate: getAttribute('Issue Date'),
    diplomaId: getAttribute('Diploma ID'),
  };
};

