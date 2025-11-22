import { useState, useEffect, useCallback } from 'react';
import { getEDUTokenContract, getDiplomaManagerContract } from '../utils/contractHelpers';

const useContract = (signer) => {
  const [eduTokenContract, setEduTokenContract] = useState(null);
  const [diplomaManagerContract, setDiplomaManagerContract] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Initialize contracts when signer is available
  useEffect(() => {
    if (signer) {
      try {
        const eduToken = getEDUTokenContract(signer);
        const diplomaManager = getDiplomaManagerContract(signer);
        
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
  }, [signer]);

  // EDU Token functions
  const getEDUBalance = useCallback(async (address) => {
    if (!eduTokenContract || !address) return '0';
    
    try {
      setLoading(true);
      const balance = await eduTokenContract.balanceOf(address);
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
    if (!eduTokenContract) {
      throw new Error('EDU Token contract not initialized');
    }

    try {
      setLoading(true);
      setError(null);
      
      const tx = await eduTokenContract.approve(spender, amount);
      const receipt = await tx.wait();
      
      return receipt;
    } catch (err) {
      console.error('Error approving EDU:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract]);

  const getAllowance = useCallback(async (owner, spender) => {
    if (!eduTokenContract || !owner || !spender) return '0';

    try {
      setLoading(true);
      const allowance = await eduTokenContract.allowance(owner, spender);
      return allowance;
    } catch (err) {
      console.error('Error getting allowance:', err);
      setError(err.message);
      return '0';
    } finally {
      setLoading(false);
    }
  }, [eduTokenContract]);

  // DiplomaManager functions
  const issueDiploma = useCallback(async (recipient, metadataURI) => {
    if (!diplomaManagerContract) {
      throw new Error('DiplomaManager contract not initialized');
    }

    try {
      setLoading(true);
      setError(null);
      
      const tx = await diplomaManagerContract.issueDiploma(recipient, metadataURI);
      const receipt = await tx.wait();
      
      // Extract token ID from events
      const event = receipt.logs.find(log => {
        try {
          const parsed = diplomaManagerContract.interface.parseLog(log);
          return parsed.name === 'DiplomaIssued';
        } catch {
          return false;
        }
      });

      let tokenId = null;
      if (event) {
        const parsed = diplomaManagerContract.interface.parseLog(event);
        tokenId = parsed.args.tokenId;
      }

      return { receipt, tokenId };
    } catch (err) {
      console.error('Error issuing diploma:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract]);

  const verifyDiploma = useCallback(async (tokenId) => {
    if (!diplomaManagerContract) {
      throw new Error('DiplomaManager contract not initialized');
    }

    try {
      setLoading(true);
      setError(null);
      
      const result = await diplomaManagerContract.verifyDiploma(tokenId);
      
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
      
      const balance = await diplomaManagerContract.balanceOf(owner);
      const diplomas = [];

      for (let i = 0; i < Number(balance); i++) {
        const tokenId = await diplomaManagerContract.tokenOfOwnerByIndex(owner, i);
        const tokenURI = await diplomaManagerContract.tokenURI(tokenId);
        const info = await diplomaManagerContract.getDiplomaInfo(tokenId);
        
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
      const price = await diplomaManagerContract.issuancePrice();
      return price;
    } catch (err) {
      console.error('Error getting issuance price:', err);
      return '0';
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
    // DiplomaManager functions
    issueDiploma,
    verifyDiploma,
    getDiplomasByOwner,
    getIssuancePrice,
  };
};

export default useContract;

