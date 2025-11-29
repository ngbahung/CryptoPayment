import { useState, useEffect, useCallback } from 'react';
import { getEDUTokenContract, getDiplomaManagerContract } from '../utils/contractHelpers';
import { batchFetchMetadata } from '../services/metadataCache';
import { parseDiplomaMetadata } from '../utils/contractHelpers';
import { getAllIssuers } from '../utils/roleHelpers';

const useContract = (web3, account) => {
  const [eduTokenContract, setEduTokenContract] = useState(null);
  const [diplomaManagerContract, setDiplomaManagerContract] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initialize contracts when web3 is available
  useEffect(() => {
    if (web3) {
      try {
        const eduToken = getEDUTokenContract(web3);
        const diplomaManager = getDiplomaManagerContract(web3);
        
        setEduTokenContract(eduToken);
        setDiplomaManagerContract(diplomaManager);
        setError(null);
      } catch (err) {
        console.error('Error initializing contracts:', err);
        setError(err.message);
      }
    } else {
      setEduTokenContract(null);
      setDiplomaManagerContract(null);
    }
  }, [web3]);

  // EDU Token functions
  const getEDUBalance = useCallback(async (address) => {
    if (!eduTokenContract || !address) return '0';
    
    try {
      setLoading(true);
      const balance = await eduTokenContract.methods.balanceOf(address).call();
      return balance;
    } catch (err) {
      console.error('Error getting EDU balance:', err);
      setError(err.message);
      return '0';
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract]);

  const approveEDU = useCallback(async (spender, amount) => {
    if (!eduTokenContract || !account) {
      throw new Error('EDU Token contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await eduTokenContract.methods.approve(spender, amount).send({ from: account });
      
      return receipt;
    } catch (err) {
      console.error('Error approving EDU:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract, account]);

  const getAllowance = useCallback(async (owner, spender) => {
    if (!eduTokenContract || !owner || !spender) return '0';

    try {
      setLoading(true);
      const allowance = await eduTokenContract.methods.allowance(owner, spender).call();
      return allowance;
    } catch (err) {
      console.error('Error getting allowance:', err);
      setError(err.message);
      return '0';
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract]);

  const transferEDUTokens = useCallback(async (to, amount) => {
    if (!eduTokenContract || !account) {
      throw new Error('EDU Token contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await eduTokenContract.methods.transfer(to, amount).send({ from: account });
      
      return receipt;
    } catch (err) {
      console.error('Error transferring EDU tokens:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract, account]);

  // DiplomaManager functions
  const issueDiploma = useCallback(async (recipient, metadataURI, graduationYear, majorCode, studentId) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      // Estimate gas first
      let gasEstimate;
      try {
        gasEstimate = await diplomaManagerContract.methods.issueDiploma(
          recipient, 
          metadataURI, 
          graduationYear, 
          majorCode, 
          studentId
        ).estimateGas({ from: account });
        console.log('Gas estimate successful:', gasEstimate);
      } catch (estimateError) {
        console.warn('Gas estimation failed, using default:', estimateError);
        // Default 1M gas for single diploma (safe default based on typical NFT mint + transfer)
        gasEstimate = '1000000';
      }

      // Cap gas limit at 16M to avoid "gas limit too high" error
      // Use 15M as safe limit (slightly below 16M cap: 16777216)
      const MAX_GAS_LIMIT = 15000000;
      const estimatedGasNum = typeof gasEstimate === 'string' ? parseInt(gasEstimate) : Number(gasEstimate);
      const gasLimit = Math.min(Math.floor(estimatedGasNum * 1.3), MAX_GAS_LIMIT); // Add 30% buffer but cap at 15M
      
      console.log(`Estimated gas: ${estimatedGasNum}, Using gas limit: ${gasLimit}`);
      
      const receipt = await diplomaManagerContract.methods.issueDiploma(
        recipient, 
        metadataURI, 
        graduationYear, 
        majorCode, 
        studentId
      ).send({ 
        from: account,
        gas: Math.floor(gasLimit).toString()
      });
      
      // Extract token ID from events
      let tokenId = null;
      if (receipt.events && receipt.events.DiplomaIssued) {
        tokenId = receipt.events.DiplomaIssued.returnValues.tokenId;
      }

      return { receipt, tokenId };
    } catch (err) {
      console.error('Error issuing diploma:', err);
      
      // Extract detailed error message - import at top level
      const detailedError = err.message || err.toString() || 'Transaction failed';
      setError(detailedError);
      
      // Throw error with original message - component will handle extraction
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const batchIssueDiploma = useCallback(async (recipients, metadataURIs, graduationYears, majorCodes, studentIds) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    if (recipients.length !== metadataURIs.length || 
        recipients.length !== graduationYears.length ||
        recipients.length !== majorCodes.length ||
        recipients.length !== studentIds.length) {
      throw new Error('All arrays must have the same length');
    }

    try {
      setLoading(true);
      setError(null);
      
      // Estimate gas first
      let gasEstimate;
      try {
        gasEstimate = await diplomaManagerContract.methods.batchIssueDiploma(
          recipients, 
          metadataURIs, 
          graduationYears, 
          majorCodes, 
          studentIds
        ).estimateGas({ from: account });
        console.log('Gas estimate successful for batch:', gasEstimate);
      } catch (estimateError) {
        console.warn('Gas estimation failed, using calculated default:', estimateError);
        // Default: ~500k per diploma for batch (more efficient than single issuances)
        const estimatedGasNum = 500000 * recipients.length + 200000; // Base + per diploma
        gasEstimate = estimatedGasNum.toString();
      }

      // Cap gas limit at 16M to avoid "gas limit too high" error
      // Use 15M as safe limit (slightly below 16M cap: 16777216)
      const MAX_GAS_LIMIT = 15000000;
      const estimatedGasNum = typeof gasEstimate === 'string' ? parseInt(gasEstimate) : Number(gasEstimate);
      const gasLimit = Math.min(Math.floor(estimatedGasNum * 1.3), MAX_GAS_LIMIT); // Add 30% buffer but cap at 15M
      
      console.log(`Estimated gas for batch (${recipients.length} diplomas): ${estimatedGasNum}, Using gas limit: ${gasLimit}`);
      
      // Warn if batch size might exceed gas limit
      if (gasLimit >= MAX_GAS_LIMIT * 0.9) {
        console.warn(`Batch size (${recipients.length}) is large, gas limit is near maximum. Consider smaller batches.`);
      }
      
      const receipt = await diplomaManagerContract.methods.batchIssueDiploma(
        recipients, 
        metadataURIs, 
        graduationYears, 
        majorCodes, 
        studentIds
      ).send({ 
        from: account,
        gas: Math.floor(gasLimit).toString()
      });
      
      // Extract token IDs from events
      const tokenIds = [];
      if (receipt.events && receipt.events.DiplomaIssued) {
        // Handle both single and multiple events
        if (Array.isArray(receipt.events.DiplomaIssued)) {
          // Multiple events
          receipt.events.DiplomaIssued.forEach(event => {
            tokenIds.push(event.returnValues.tokenId);
          });
        } else {
          // Single event
          tokenIds.push(receipt.events.DiplomaIssued.returnValues.tokenId);
        }
      }

      return { receipt, tokenIds };
    } catch (err) {
      console.error('Error batch issuing diplomas:', err);
      
      // Extract detailed error message
      let detailedError = err.message || err.toString() || 'Batch transaction failed';
      
      // Add batch-specific context
      if (detailedError.includes('payment transfer failed') || detailedError.includes('Insufficient')) {
        detailedError += `\n\nNote: Check that ALL recipients have sufficient EDU tokens and have approved the contract.`;
      }
      
      setError(detailedError);
      
      // Throw error - component will handle extraction
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const verifyDiploma = useCallback(async (tokenId) => {
    if (!diplomaManagerContract) {
      throw new Error('DiplomaManager contract not initialized');
    }

    try {
      setLoading(true);
      setError(null);
      
      const result = await diplomaManagerContract.methods.verifyDiploma(tokenId).call();
      
      return {
        isValid: result[0],
        owner: result[1],
        metadataURI: result[2],
        issueDate: result[3],
      };
    } catch (err) {
      console.error('Error verifying diploma:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract]);

  const getDiplomasByOwner = useCallback(async (owner) => {
    if (!diplomaManagerContract || !owner) return [];

    try {
      setLoading(true);
      setError(null);
      
      const balance = await diplomaManagerContract.methods.balanceOf(owner).call();
      const diplomas = [];

      for (let i = 0; i < Number(balance); i++) {
        const tokenId = await diplomaManagerContract.methods.tokenOfOwnerByIndex(owner, i).call();
        const tokenURI = await diplomaManagerContract.methods.tokenURI(tokenId).call();
        const info = await diplomaManagerContract.methods.getDiplomaInfo(tokenId).call();
        
        diplomas.push({
          tokenId: tokenId.toString(),
          tokenURI,
          recipient: info.recipient,
          issueDate: info.issueDate,
          isValid: info.isValid,
        });
      }

      return diplomas;
    } catch (err) {
      console.error('Error getting diplomas:', err);
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract]);

  const getIssuancePrice = useCallback(async () => {
    if (!diplomaManagerContract) return '0';

    try {
      const price = await diplomaManagerContract.methods.issuancePrice().call();
      return price;
    } catch (err) {
      console.error('Error getting issuance price:', err);
      return '0';
    }
  }, [diplomaManagerContract]);

  // Admin functions
  const setIssuancePrice = useCallback(async (price) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.setIssuancePrice(price).send({ from: account });
      return receipt;
    } catch (err) {
      console.error('Error setting issuance price:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const addIssuer = useCallback(async (issuerAddress) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.addIssuer(issuerAddress).send({ from: account });
      return receipt;
    } catch (err) {
      console.error('Error adding issuer:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const removeIssuer = useCallback(async (issuerAddress) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.removeIssuer(issuerAddress).send({ from: account });
      return receipt;
    } catch (err) {
      console.error('Error removing issuer:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const revokeDiploma = useCallback(async (tokenId) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.revokeDiploma(tokenId).send({ from: account });
      return receipt;
    } catch (err) {
      console.error('Error revoking diploma:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const checkRole = useCallback(async (address, role) => {
    if (!diplomaManagerContract || !address || !role) return false;

    try {
      const hasRole = await diplomaManagerContract.methods.hasRole(role, address).call();
      return hasRole;
    } catch (err) {
      console.error('Error checking role:', err);
      return false;
    }
  }, [diplomaManagerContract]);

  const getAllDiplomas = useCallback(async (onProgress = null) => {
    if (!diplomaManagerContract) {
      throw new Error('DiplomaManager contract not initialized');
    }

    try {
      setLoading(true);
      setError(null);

      // Get total supply of diplomas
      const totalSupply = await diplomaManagerContract.methods.totalSupply().call();
      const total = Number(totalSupply);

      if (total === 0) {
        if (onProgress) onProgress(100, 100);
        return [];
      }

      const diplomas = [];
      const metadataURIs = [];

      // First pass: Fetch blockchain data for all diplomas
      for (let i = 0; i < total; i++) {
        try {
          const tokenId = await diplomaManagerContract.methods.tokenByIndex(i).call();
          const tokenURI = await diplomaManagerContract.methods.tokenURI(tokenId).call();
          const info = await diplomaManagerContract.methods.getDiplomaInfo(tokenId).call();
          const owner = await diplomaManagerContract.methods.ownerOf(tokenId).call();

          diplomas.push({
            tokenId: tokenId.toString(),
            tokenURI,
            recipient: info.recipient,
            owner,
            issueDate: info.issueDate,
            isValid: info.isValid,
            metadata: null, // Will be filled in next step
          });

          metadataURIs.push(tokenURI);

          // Report blockchain fetch progress (0-50% of total)
          if (onProgress) {
            const blockchainProgress = Math.floor(((i + 1) / total) * 50);
            onProgress(blockchainProgress, 100);
          }
        } catch (err) {
          console.error(`Error fetching diploma at index ${i}:`, err);
        }
      }

      // Second pass: Batch fetch IPFS metadata with caching
      const metadataList = await batchFetchMetadata(
        metadataURIs,
        (current, metadataTotal) => {
          // Report IPFS fetch progress (50-100% of total)
          if (onProgress) {
            const ipfsProgress = 50 + Math.floor((current / metadataTotal) * 50);
            onProgress(ipfsProgress, 100);
          }
        },
        5 // Batch size
      );

      // Third pass: Parse and attach metadata to diplomas
      diplomas.forEach((diploma, index) => {
        if (metadataList[index]) {
          try {
            diploma.metadata = parseDiplomaMetadata(metadataList[index]);
          } catch (err) {
            console.error(`Error parsing metadata for token ${diploma.tokenId}:`, err);
            diploma.metadata = null;
          }
        }
      });

      if (onProgress) onProgress(100, 100);

      return diplomas;
    } catch (err) {
      console.error('Error getting all diplomas:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract]);

  const checkDiplomaIdExists = useCallback(async (diplomaId) => {
    if (!diplomaManagerContract || !diplomaId) return false;

    try {
      // Get all DiplomaIssued events
      const events = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
        fromBlock: 0,
        toBlock: 'latest'
      });

      // Fetch metadata for each diploma and check diploma ID
      for (const event of events) {
        const { metadataURI } = event.returnValues;
        try {
          const metadata = await batchFetchMetadata([metadataURI]);
          if (metadata && metadata[0]) {
            const parsedMetadata = parseDiplomaMetadata(metadata[0]);
            if (parsedMetadata && parsedMetadata.diplomaId === diplomaId) {
              return true; // Diploma ID already exists
            }
          }
        } catch (err) {
          console.warn('Error checking diploma ID:', err);
        }
      }

      return false; // Diploma ID does not exist
    } catch (err) {
      console.error('Error checking diploma ID existence:', err);
      return false;
    }
  }, [diplomaManagerContract]);

  /**
   * Get all issuers with statistics
   * @returns {Promise<Array>} Array of issuer objects with stats
   */
  const getIssuersWithStats = useCallback(async () => {
    if (!diplomaManagerContract) {
      console.log('No diploma manager contract available');
      return [];
    }

    try {
      setLoading(true);
      
      console.log('Getting all issuers from events...');
      // Get all issuers from events
      const issuers = await getAllIssuers(diplomaManagerContract);
      console.log('Raw issuers found:', issuers.length, issuers);
      
      console.log('Fetching DiplomaIssued events...');
      // Get all DiplomaIssued events
      const diplomaEvents = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
        fromBlock: 0,
        toBlock: 'latest'
      });
      console.log('DiplomaIssued events found:', diplomaEvents.length);

      // Count diplomas issued by each issuer
      const diplomaCountMap = new Map();
      
      for (const event of diplomaEvents) {
        const txHash = event.transactionHash;
        
        try {
          // Get transaction to check who sent it (the issuer)
          const tx = await diplomaManagerContract._requestManager.provider.eth.getTransaction(txHash);
          const issuerAddress = tx.from.toLowerCase();
          
          diplomaCountMap.set(
            issuerAddress, 
            (diplomaCountMap.get(issuerAddress) || 0) + 1
          );
        } catch (err) {
          console.warn(`Failed to get transaction ${txHash}:`, err);
        }
      }

      console.log('Diploma count by issuer:', Array.from(diplomaCountMap.entries()));

      // Enrich issuer data with diploma counts
      const issuersWithStats = issuers.map(issuer => ({
        ...issuer,
        diplomasIssued: diplomaCountMap.get(issuer.address.toLowerCase()) || 0
      }));

      console.log('Final issuers with stats:', issuersWithStats);
      return issuersWithStats;
    } catch (err) {
      console.error('Error getting issuers with stats:', err);
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract]);

  return {
    eduTokenContract,
    diplomaManagerContract,
    loading,
    error,
    // EDU Token functions
    getEDUBalance,
    approveEDU,
    getAllowance,
    transferEDUTokens,
    // DiplomaManager functions
    issueDiploma,
    batchIssueDiploma,
    verifyDiploma,
    getDiplomasByOwner,
    getAllDiplomas,
    getIssuancePrice,
    checkDiplomaIdExists,
    // Admin functions
    setIssuancePrice,
    addIssuer,
    removeIssuer,
    revokeDiploma,
    checkRole,
    getIssuersWithStats,
  };
};

export default useContract;

