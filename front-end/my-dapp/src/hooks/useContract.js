import { useState, useEffect, useCallback } from 'react';
import Web3 from 'web3';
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

    // Validate inputs before transaction
    for (let i = 0; i < recipients.length; i++) {
      if (!recipients[i] || recipients[i] === '0x0000000000000000000000000000000000000000') {
        throw new Error(`Invalid recipient at index ${i}: address cannot be zero`);
      }
      if (!metadataURIs[i] || metadataURIs[i].trim().length === 0) {
        throw new Error(`Empty metadata URI at index ${i}`);
      }
    }

    try {
      setLoading(true);
      setError(null);
      
      // Log transaction details for debugging
      let issuancePrice = 'unknown';
      try {
        issuancePrice = await diplomaManagerContract.methods.issuancePrice().call();
      } catch (e) {
        console.warn('Could not fetch issuance price:', e);
      }
      console.log('Batch issue transaction details:', {
        recipientCount: recipients.length,
        recipients: recipients,
        issuancePrice: issuancePrice,
        issuer: account
      });
      
      // Estimate gas first (this will also validate the transaction)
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
      } catch (err) {
        console.warn('Gas estimation failed - transaction will likely revert:', err);
        // If gas estimation fails, the transaction will likely fail too
        // But we'll still try to send it with a calculated gas limit
        const estimatedGasNum = 500000 * recipients.length + 200000; // Base + per diploma
        gasEstimate = estimatedGasNum.toString();
        
        // Try to extract revert reason from gas estimation error
        if (err.message) {
          const errorMsg = err.message.toLowerCase();
          if (errorMsg.includes('payment') || errorMsg.includes('transfer') || errorMsg.includes('balance') || errorMsg.includes('allowance')) {
            throw new Error('Gas estimation failed: Payment transfer will fail. Please ensure all recipients have sufficient EDU tokens and have approved the contract.');
          }
        }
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
        const events = receipt.events.DiplomaIssued;
        
        // Log event structure for debugging
        console.log('DiplomaIssued events structure:', {
          isArray: Array.isArray(events),
          type: typeof events,
          keys: Object.keys(events),
          events: events
        });
        
        // Handle different event structures
        if (Array.isArray(events)) {
          // Multiple events as array
          events.forEach(event => {
            if (event && event.returnValues && event.returnValues.tokenId) {
              tokenIds.push(event.returnValues.tokenId.toString());
            }
          });
        } else if (events.returnValues && events.returnValues.tokenId) {
          // Single event object
          tokenIds.push(events.returnValues.tokenId.toString());
        } else {
          // Multiple events as object with numeric keys (Web3.js format)
          // Events might be structured as { 0: event1, 1: event2, ... }
          const eventKeys = Object.keys(events).filter(key => !isNaN(parseInt(key)));
          
          if (eventKeys.length > 0) {
            // Sort keys numerically to maintain order
            eventKeys.sort((a, b) => parseInt(a) - parseInt(b));
            eventKeys.forEach(key => {
              const event = events[key];
              if (event && event.returnValues && event.returnValues.tokenId) {
                tokenIds.push(event.returnValues.tokenId.toString());
              }
            });
          } else {
            // Try to iterate over all properties
            Object.keys(events).forEach(key => {
              const event = events[key];
              if (event && event.returnValues && event.returnValues.tokenId) {
                tokenIds.push(event.returnValues.tokenId.toString());
              }
            });
          }
        }
      } else {
        console.warn('No DiplomaIssued events found in receipt');
        console.log('Available events:', Object.keys(receipt.events || {}));
      }

      console.log('Extracted token IDs:', tokenIds);
      console.log('Expected count:', recipients.length, 'Extracted count:', tokenIds.length);
      
      // If we didn't get all token IDs from events, try to calculate them from the input data
      if (tokenIds.length < recipients.length) {
        console.warn('Not all token IDs extracted from events, calculating from input data...');
        const calculatedTokenIds = [];
        for (let i = 0; i < recipients.length; i++) {
          const tokenId = (graduationYears[i] * 1000000) + (majorCodes[i] * 10000) + studentIds[i];
          calculatedTokenIds.push(tokenId.toString());
        }
        console.log('Calculated token IDs:', calculatedTokenIds);
        // Use calculated IDs if we got fewer from events
        if (calculatedTokenIds.length === recipients.length) {
          return { receipt, tokenIds: calculatedTokenIds };
        }
      }
      
      return { receipt, tokenIds };
    } catch (err) {
      console.error('Error batch issuing diplomas:', err);
      
      // Safely log error details (handle BigInt values)
      try {
        const errorDetails = {
          message: err.message,
          reason: err.reason,
          receipt: err.receipt ? {
            status: err.receipt.status,
            transactionHash: err.receipt.transactionHash,
            gasUsed: err.receipt.gasUsed?.toString(),
            blockNumber: err.receipt.blockNumber?.toString(),
          } : null,
          data: err.data,
          code: err.code,
        };
        console.error('Error details:', errorDetails);
      } catch (logErr) {
        console.error('Could not log error details:', logErr);
      }
      
      // Extract detailed error message
      let detailedError = err.message || err.toString() || 'Batch transaction failed';
      let revertReason = null;
      
      // Try to extract revert reason from error
      if (err.receipt && (err.receipt.status === '0x0' || err.receipt.status === 0)) {
        // Transaction was reverted
        detailedError = 'Transaction was reverted by the smart contract.';
        
        // Try multiple methods to extract revert reason
        if (err.reason) {
          revertReason = err.reason;
          detailedError += ` Reason: ${err.reason}`;
        } else if (err.data) {
          // Try to decode error data
          try {
            // Check if it's a revert reason string
            if (typeof err.data === 'string' && err.data.startsWith('0x08c379a0')) {
              // This is a revert with reason string
              const decoded = web3.eth.abi.decodeParameter('string', '0x' + err.data.slice(138));
              revertReason = decoded;
              detailedError += ` Reason: ${decoded}`;
            } else if (err.data.message) {
              revertReason = err.data.message;
              detailedError += ` Reason: ${err.data.message}`;
            }
          } catch (decodeErr) {
            console.warn('Could not decode revert reason:', decodeErr);
          }
        }
        
        // If we still don't have a reason, try to extract from error message
        if (!revertReason && err.message) {
          const errorMsg = err.message.toLowerCase();
          
          // Try to match common revert patterns
          const revertPatterns = [
            /revert\s+(.+)/i,
            /execution reverted:\s*(.+)/i,
            /reverted\s+(.+)/i,
            /reason:\s*(.+)/i,
            /"([^"]+)"/, // Extract quoted strings
          ];
          
          for (const pattern of revertPatterns) {
            const match = err.message.match(pattern);
            if (match && match[1]) {
              revertReason = match[1].trim();
              detailedError += ` Reason: ${revertReason}`;
              break;
            }
          }
          
          // Check for specific error patterns
          if (!revertReason) {
            if (errorMsg.includes('duplicate token id') || errorMsg.includes('token already minted')) {
              revertReason = 'Duplicate token ID';
              detailedError += ' One or more token IDs already exist.';
            } else if (errorMsg.includes('payment transfer failed') || errorMsg.includes('insufficient') || errorMsg.includes('transferfrom')) {
              revertReason = 'Payment transfer failed';
              detailedError += ' Payment transfer failed - recipient has insufficient balance or allowance.';
            } else if (errorMsg.includes('invalid recipient')) {
              revertReason = 'Invalid recipient';
              detailedError += ' Invalid recipient address.';
            } else if (errorMsg.includes('empty metadata uri')) {
              revertReason = 'Empty metadata URI';
              detailedError += ' Empty metadata URI.';
            } else if (errorMsg.includes('array length mismatch')) {
              revertReason = 'Array length mismatch';
              detailedError += ' Array length mismatch.';
            }
          }
        }
      }
      
      // Add specific error context based on common issues
      if (revertReason) {
        const reasonLower = revertReason.toLowerCase();
        if (reasonLower.includes('duplicate') || reasonLower.includes('already minted')) {
          detailedError += '\n\nNote: One or more token IDs already exist. Check your graduationYear, majorCode, and studentId combinations.';
        } else if (reasonLower.includes('payment') || reasonLower.includes('transfer') || reasonLower.includes('balance') || reasonLower.includes('allowance')) {
          detailedError += '\n\n⚠️ MOST LIKELY CAUSE: Payment transfer failed.';
          detailedError += '\n\nEach recipient must:';
          detailedError += '\n1. Have enough EDU tokens (at least the issuance price)';
          detailedError += '\n2. Have approved the DiplomaManager contract to spend their tokens';
          detailedError += '\n\nTo fix:';
          detailedError += '\n- Check each recipient\'s EDU balance';
          detailedError += '\n- Ensure each recipient has approved the contract (use "Approve Tokens" tab)';
          detailedError += '\n- Verify the issuance price matches what recipients have';
        } else if (reasonLower.includes('invalid recipient')) {
          detailedError += '\n\nNote: One or more recipient addresses are invalid (address(0)).';
        } else if (reasonLower.includes('empty metadata')) {
          detailedError += '\n\nNote: One or more metadata URIs are empty.';
        } else if (reasonLower.includes('array length')) {
          detailedError += '\n\nNote: The arrays (recipients, metadataURIs, graduationYears, majorCodes, studentIds) must all have the same length.';
        }
      } else {
        // No specific reason found, provide general troubleshooting
        detailedError += '\n\nCommon causes of batch issue failures:';
        detailedError += '\n1. Recipients have insufficient EDU tokens or allowance (MOST COMMON)';
        detailedError += '\n2. Duplicate token IDs (same graduationYear + majorCode + studentId)';
        detailedError += '\n3. Invalid recipient addresses';
        detailedError += '\n4. Empty metadata URIs';
        detailedError += '\n\nCheck the browser console (F12) for more details.';
      }
      
      setError(detailedError);
      
      // Throw error with enhanced message
      const enhancedError = new Error(detailedError);
      enhancedError.originalError = err;
      enhancedError.revertReason = revertReason;
      throw enhancedError;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, account, web3]);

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

      // Get web3 instance for transaction lookups
      let web3Instance = null;
      if (web3 && web3.eth) {
        web3Instance = web3;
      } else if (diplomaManagerContract.currentProvider) {
        try {
          web3Instance = new Web3(diplomaManagerContract.currentProvider);
        } catch (err) {
          console.warn('Could not create Web3 instance from contract provider:', err);
        }
      }

      // Fetch all DiplomaIssued events to get issuer information
      const issuerMap = new Map(); // tokenId -> issuer address
      if (web3Instance) {
        try {
          const events = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
            fromBlock: 0,
            toBlock: 'latest'
          });

          // Get issuer for each event by checking transaction sender
          for (const event of events) {
            try {
              const tokenId = event.returnValues.tokenId.toString();
              const txHash = event.transactionHash;
              const tx = await web3Instance.eth.getTransaction(txHash);
              if (tx && tx.from) {
                issuerMap.set(tokenId, tx.from.toLowerCase());
              }
            } catch (err) {
              console.warn(`Error getting issuer for token ${event.returnValues.tokenId}:`, err);
            }
          }
        } catch (err) {
          console.warn('Error fetching DiplomaIssued events for issuer info:', err);
        }
      }

      const diplomas = [];
      const metadataURIs = [];

      // First pass: Fetch blockchain data for all diplomas
      for (let i = 0; i < total; i++) {
        try {
          const tokenId = await diplomaManagerContract.methods.tokenByIndex(i).call();
          const tokenIdStr = tokenId.toString();
          const tokenURI = await diplomaManagerContract.methods.tokenURI(tokenId).call();
          const info = await diplomaManagerContract.methods.getDiplomaInfo(tokenId).call();
          const owner = await diplomaManagerContract.methods.ownerOf(tokenId).call();

          diplomas.push({
            tokenId: tokenIdStr,
            tokenURI,
            recipient: info.recipient,
            owner,
            issueDate: info.issueDate,
            isValid: info.isValid,
            issuer: issuerMap.get(tokenIdStr) || null, // Add issuer information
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
  }, [diplomaManagerContract, web3]);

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
      const error = new Error('No diploma manager contract available. Please ensure you are connected to the correct network and the contract is deployed.');
      console.error('[useContract] getIssuersWithStats:', error.message);
      throw error; // Throw instead of returning empty array
    }

    try {
      setLoading(true);
      
      console.log('[useContract] Getting all issuers from events...');
      // Get all issuers from events - pass web3 instance if available
      const web3Instance = web3 || (diplomaManagerContract.currentProvider ? new Web3(diplomaManagerContract.currentProvider) : null);
      const issuers = await getAllIssuers(diplomaManagerContract, web3Instance);
      console.log('[useContract] Raw issuers found:', issuers.length, issuers);
      
      console.log('[useContract] Fetching DiplomaIssued events...');
      // Get all DiplomaIssued events
      const diplomaEvents = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
        fromBlock: 0,
        toBlock: 'latest'
      });
      console.log('[useContract] DiplomaIssued events found:', diplomaEvents.length);

      // Count diplomas issued by each issuer
      const diplomaCountMap = new Map();
      
      // Reuse web3Instance from above for transaction lookups
      for (const event of diplomaEvents) {
        const txHash = event.transactionHash;
        
        try {
          // Get transaction to check who sent it (the issuer)
          const tx = await web3Instance.eth.getTransaction(txHash);
          const issuerAddress = tx.from.toLowerCase();
          
          diplomaCountMap.set(
            issuerAddress, 
            (diplomaCountMap.get(issuerAddress) || 0) + 1
          );
        } catch (err) {
          console.warn(`[useContract] Failed to get transaction ${txHash}:`, err);
        }
      }

      console.log('[useContract] Diploma count by issuer:', Array.from(diplomaCountMap.entries()));

      // Enrich issuer data with diploma counts
      const issuersWithStats = issuers.map(issuer => ({
        ...issuer,
        diplomasIssued: diplomaCountMap.get(issuer.address.toLowerCase()) || 0
      }));

      console.log('[useContract] Final issuers with stats:', issuersWithStats);
      return issuersWithStats;
    } catch (err) {
      console.error('[useContract] Error getting issuers with stats:', err);
      console.error('[useContract] Error details:', {
        message: err.message,
        stack: err.stack,
        name: err.name
      });
      setError(err.message);
      // Re-throw the error so the component can handle it
      throw err;
    } finally {
      setLoading(false);
    }
  }, [diplomaManagerContract, web3]);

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

