// Network Configuration
export const SEPOLIA_NETWORK = {
  chainId: '0xaa36a7', // 11155111 in hex
  chainIdDecimal: 11155111,
  chainName: 'Sepolia Test Network',
  nativeCurrency: {
    name: 'Sepolia ETH',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: ['https://sepolia.infura.io/v3/'],
  blockExplorerUrls: ['https://sepolia.etherscan.io/'],
};

// Contract Addresses (will be updated after deployment)
export const CONTRACTS = {
  EDU_TOKEN: '', // Will be filled from deployed-addresses.json
  DIPLOMA_MANAGER: '', // Will be filled from deployed-addresses.json
};

// IPFS Configuration
export const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';
export const BACKEND_API_URL = process.env.REACT_APP_BACKEND_API_URL || 'http://localhost:3001/api';

// Encryption Configuration
// Note: In production, this should be securely managed (e.g., via backend API)
// For now, we'll use an environment variable or fetch from backend
export const ENCRYPTION_KEY = process.env.REACT_APP_ENCRYPTION_KEY || '';

// Diagnostic logging for encryption key (only in development)
if (process.env.NODE_ENV === 'development') {
  if (ENCRYPTION_KEY) {
    const keyLength = ENCRYPTION_KEY.length;
    const keyPreview = keyLength > 8 
      ? `${ENCRYPTION_KEY.substring(0, 4)}...${ENCRYPTION_KEY.substring(keyLength - 4)}`
      : '***';
    console.log(`🔑 Encryption key loaded: length=${keyLength}, preview=${keyPreview}`);
  } else {
    console.warn('⚠️ REACT_APP_ENCRYPTION_KEY is not set! Decryption will fail for encrypted metadata.');
  }
}

// UI Constants
export const DIPLOMA_ISSUANCE_PRICE = '100'; // EDU tokens

// Block Explorer
export const getEtherscanUrl = (address, type = 'address') => {
  return `https://sepolia.etherscan.io/${type}/${address}`;
};

// Get Etherscan URL for NFT token
export const getEtherscanTokenUrl = (contractAddress, tokenId) => {
  if (!contractAddress || !tokenId) {
    return '#';
  }
  // Format: https://sepolia.etherscan.io/token/{contractAddress}?a={tokenId}
  return `https://sepolia.etherscan.io/token/${contractAddress}?a=${tokenId}`;
};

export const getIpfsUrl = (cid) => {
  if (cid.startsWith('ipfs://')) {
    return cid.replace('ipfs://', IPFS_GATEWAY);
  }
  return `${IPFS_GATEWAY}${cid}`;
};

