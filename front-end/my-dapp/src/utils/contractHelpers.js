import Web3 from 'web3';
import EDUTokenArtifact from '../contracts/EDUToken.json';
import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';

/**
 * Get EDU Token contract instance
 * @param {Web3} web3 - Web3 instance
 * @returns {Contract} EDU Token contract
 */
export const getEDUTokenContract = (web3) => {
  if (!EDUTokenArtifact.address) {
    throw new Error('EDU Token address not configured');
  }
  return new web3.eth.Contract(EDUTokenArtifact.abi, EDUTokenArtifact.address);
};

/**
 * Get DiplomaManager contract instance
 * @param {Web3} web3 - Web3 instance
 * @returns {Contract} DiplomaManager contract
 */
export const getDiplomaManagerContract = (web3) => {
  if (!DiplomaManagerArtifact.address) {
    throw new Error('DiplomaManager address not configured');
  }
  return new web3.eth.Contract(DiplomaManagerArtifact.abi, DiplomaManagerArtifact.address);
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
 * @param {string|number} amount - Amount in wei
 * @param {number} decimals - Token decimals
 * @returns {string} Formatted amount
 */
export const formatTokenAmount = (amount, decimals = 18) => {
  try {
    if (!amount) return '0';
    const web3 = new Web3();
    // Convert to string if it's a BigInt
    const amountStr = amount.toString();
    return web3.utils.fromWei(amountStr, decimals === 18 ? 'ether' : 'wei');
  } catch (error) {
    console.error('Error formatting token amount:', error);
    return '0';
  }
};

/**
 * Parse token amount from string to wei
 * @param {string} amount - Amount as string
 * @param {number} decimals - Token decimals
 * @returns {string} Amount in wei
 */
export const parseTokenAmount = (amount, decimals = 18) => {
  try {
    const web3 = new Web3();
    return web3.utils.toWei(amount.toString(), decimals === 18 ? 'ether' : 'wei');
  } catch (error) {
    console.error('Error parsing token amount:', error);
    return '0';
  }
};

/**
 * Compare two wei amounts (as strings)
 * @param {string|number} amount1 - First amount in wei
 * @param {string|number} amount2 - Second amount in wei
 * @returns {number} -1 if amount1 < amount2, 0 if equal, 1 if amount1 > amount2
 */
export const compareWeiAmounts = (amount1, amount2) => {
  const str1 = amount1.toString();
  const str2 = amount2.toString();
  
  // Remove leading zeros for accurate comparison
  const num1 = str1.replace(/^0+/, '') || '0';
  const num2 = str2.replace(/^0+/, '') || '0';
  
  // Compare lengths first (longer = bigger)
  if (num1.length !== num2.length) {
    return num1.length > num2.length ? 1 : -1;
  }
  
  // If same length, compare digit by digit
  return num1.localeCompare(num2);
};

/**
 * Wait for transaction with user-friendly status
 * @param {Web3} web3 - Web3 instance
 * @param {Promise} txPromise - Transaction promise (send() call)
 * @param {Function} onStatus - Callback for status updates
 * @returns {Object} Transaction receipt
 */
export const waitForTransaction = async (web3, txPromise, onStatus) => {
  try {
    onStatus && onStatus('pending', 'Transaction pending...');
    
    // Transaction promise returns PromiEvent in web3
    return new Promise((resolve, reject) => {
      txPromise
        .on('transactionHash', (hash) => {
          onStatus && onStatus('mining', 'Transaction submitted, waiting for confirmation...', hash);
        })
        .on('receipt', (receipt) => {
          onStatus && onStatus('success', 'Transaction confirmed!', receipt.transactionHash);
          resolve(receipt);
        })
        .on('error', (error) => {
          onStatus && onStatus('error', error.message);
          reject(error);
        });
    });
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

