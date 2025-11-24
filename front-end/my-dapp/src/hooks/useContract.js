import { useState, useEffect, useCallback } from 'react';
import { getEDUTokenContract, getDiplomaManagerContract } from '../utils/contractHelpers';
import { batchFetchMetadata } from '../services/metadataCache';
import { parseDiplomaMetadata } from '../utils/contractHelpers';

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
  const issueDiploma = useCallback(async (recipient, metadataURI) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.issueDiploma(recipient, metadataURI).send({ from: account });
      
      // Extract token ID from events
      let tokenId = null;
      if (receipt.events && receipt.events.DiplomaIssued) {
        tokenId = receipt.events.DiplomaIssued.returnValues.tokenId;
      }

      return { receipt, tokenId };
    } catch (err) {
      console.error('Error issuing diploma:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account]);

  const batchIssueDiploma = useCallback(async (recipients, metadataURIs) => {
    if (!diplomaManagerContract || !account) {
      throw new Error('DiplomaManager contract not initialized or no account');
    }

    if (recipients.length !== metadataURIs.length) {
      throw new Error('Recipients and metadataURIs arrays must have the same length');
    }

    try {
      setLoading(true);
      setError(null);
      
      const receipt = await diplomaManagerContract.methods.batchIssueDiploma(recipients, metadataURIs).send({ from: account });
      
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
      setError(err.message);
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
    // Admin functions
    setIssuancePrice,
    addIssuer,
    removeIssuer,
    revokeDiploma,
    checkRole,
  };
};

export default useContract;

