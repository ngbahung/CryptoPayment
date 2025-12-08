import Web3 from 'web3';

/**
 * Role constants - must match the smart contract role definitions
 */
export const ROLES = {
  DEFAULT_ADMIN_ROLE: '0x0000000000000000000000000000000000000000000000000000000000000000',
  ADMIN_ROLE: Web3.utils.keccak256('ADMIN_ROLE'),
  ISSUER_ROLE: Web3.utils.keccak256('ISSUER_ROLE'),
};

/**
 * Check if an account has a specific role
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @param {string} account - Address to check
 * @param {string} role - Role hash to check
 * @returns {Promise<boolean>} True if account has the role
 */
export const checkUserRole = async (diplomaManagerContract, account, role) => {
  if (!diplomaManagerContract || !account || !role) {
    return false;
  }

  try {
    const hasRole = await diplomaManagerContract.methods.hasRole(role, account).call();
    return hasRole;
  } catch (error) {
    console.error('Error checking role:', error);
    return false;
  }
};

/**
 * Check if an account has the ISSUER_ROLE
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @param {string} account - Address to check
 * @returns {Promise<boolean>} True if account has ISSUER_ROLE
 */
export const hasIssuerRole = async (diplomaManagerContract, account) => {
  return checkUserRole(diplomaManagerContract, account, ROLES.ISSUER_ROLE);
};

/**
 * Check if an account has the ADMIN_ROLE
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @param {string} account - Address to check
 * @returns {Promise<boolean>} True if account has ADMIN_ROLE
 */
export const hasAdminRole = async (diplomaManagerContract, account) => {
  return checkUserRole(diplomaManagerContract, account, ROLES.ADMIN_ROLE);
};

/**
 * Get all roles for an account
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @param {string} account - Address to check
 * @returns {Promise<Object>} Object with role flags
 */
export const getUserRoles = async (diplomaManagerContract, account) => {
  if (!diplomaManagerContract || !account) {
    return {
      isAdmin: false,
      isIssuer: false,
      roles: [],
    };
  }

  try {
    const [isAdmin, isIssuer] = await Promise.all([
      hasAdminRole(diplomaManagerContract, account),
      hasIssuerRole(diplomaManagerContract, account),
    ]);

    const roles = [];
    if (isAdmin) roles.push('ADMIN');
    if (isIssuer) roles.push('ISSUER');

    return {
      isAdmin,
      isIssuer,
      roles,
    };
  } catch (error) {
    console.error('Error getting user roles:', error);
    return {
      isAdmin: false,
      isIssuer: false,
      roles: [],
    };
  }
};

/**
 * Get role name from role hash
 * @param {string} roleHash - Role hash
 * @returns {string} Role name
 */
export const getRoleName = (roleHash) => {
  switch (roleHash) {
    case ROLES.DEFAULT_ADMIN_ROLE:
      return 'DEFAULT_ADMIN';
    case ROLES.ADMIN_ROLE:
      return 'ADMIN';
    case ROLES.ISSUER_ROLE:
      return 'ISSUER';
    default:
      return 'UNKNOWN';
  }
};

/**
 * Format role for display
 * @param {string} roleName - Role name
 * @returns {Object} Display properties for the role
 */
export const formatRoleDisplay = (roleName) => {
  const roleDisplayMap = {
    ADMIN: {
      label: 'Admin',
      color: '#dc3545',
      description: 'Can manage system settings, issuers, and revoke diplomas',
    },
    ISSUER: {
      label: 'Issuer',
      color: '#007bff',
      description: 'Can issue diplomas to students',
    },
    DEFAULT_ADMIN: {
      label: 'Super Admin',
      color: '#6f42c1',
      description: 'Has all administrative permissions',
    },
  };

  return roleDisplayMap[roleName] || {
    label: roleName,
    color: '#6c757d',
    description: 'Unknown role',
  };
};

/**
 * Get all issuers from blockchain events and diploma issuances
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @returns {Promise<Array>} Array of issuer objects with { address, dateAdded, isActive }
 */
export const getAllIssuers = async (diplomaManagerContract, web3Instance = null) => {
  if (!diplomaManagerContract) {
    return [];
  }
  
  // Get web3 instance - try multiple ways
  let web3 = web3Instance;
  if (!web3) {
    // Try to get from contract's currentProvider
    if (diplomaManagerContract.currentProvider) {
      web3 = new Web3(diplomaManagerContract.currentProvider);
    } else if (diplomaManagerContract._requestManager && diplomaManagerContract._requestManager.provider) {
      web3 = new Web3(diplomaManagerContract._requestManager.provider);
    } else {
      // Fallback: create new Web3 instance (will use window.ethereum if available)
      web3 = new Web3(window.ethereum || 'http://localhost:8545');
    }
  }

  try {
    // Build a map of issuers
    const issuersMap = new Map();

    // First, check the contract owner/deployer
    // The deployer gets ISSUER_ROLE in constructor but no event is emitted
    try {
      const ownerAddress = await diplomaManagerContract.methods.owner().call();
      if (ownerAddress) {
        const hasIssuerRole = await checkUserRole(diplomaManagerContract, ownerAddress, ROLES.ISSUER_ROLE);
        
        if (hasIssuerRole) {
          console.log(`Deployer ${ownerAddress} has ISSUER_ROLE, adding to list`);
          
          // Try to get the deployment block/timestamp
          // We'll use the contract creation as the dateAdded
          issuersMap.set(ownerAddress.toLowerCase(), {
            address: ownerAddress,
            dateAdded: 'Contract Deployment',
            timestamp: 0, // Will be at the beginning of the list
            isActive: true,
            blockNumber: 0,
            isDeployer: true
          });
        }
      }
    } catch (err) {
      console.warn('Could not fetch contract owner:', err);
    }

    // Fetch all RoleGranted events for ISSUER_ROLE
    console.log('[getAllIssuers] Fetching RoleGranted events with role:', ROLES.ISSUER_ROLE);
    let grantedEvents = [];
    try {
      grantedEvents = await diplomaManagerContract.getPastEvents('RoleGranted', {
        fromBlock: 0,
        toBlock: 'latest',
        filter: {
          role: ROLES.ISSUER_ROLE
        }
      });
      console.log('[getAllIssuers] Found', grantedEvents.length, 'RoleGranted events for ISSUER_ROLE');
    } catch (err) {
      console.warn('[getAllIssuers] Error fetching RoleGranted events with filter, trying without filter:', err);
      // Fallback: fetch all RoleGranted events and filter manually
      try {
        const allGrantedEvents = await diplomaManagerContract.getPastEvents('RoleGranted', {
          fromBlock: 0,
          toBlock: 'latest'
        });
        console.log('[getAllIssuers] Found', allGrantedEvents.length, 'total RoleGranted events');
        grantedEvents = allGrantedEvents.filter(event => {
          const eventRole = event.returnValues.role;
          return eventRole && eventRole.toLowerCase() === ROLES.ISSUER_ROLE.toLowerCase();
        });
        console.log('[getAllIssuers] Filtered to', grantedEvents.length, 'ISSUER_ROLE events');
      } catch (fallbackErr) {
        console.error('[getAllIssuers] Error fetching RoleGranted events (fallback also failed):', fallbackErr);
      }
    }

    // Process granted events
    for (const event of grantedEvents) {
      try {
        const { account, role } = event.returnValues;
        console.log('[getAllIssuers] Processing RoleGranted event:', { account, role, blockNumber: event.blockNumber });
        
        // Verify this is actually for ISSUER_ROLE
        if (role && role.toLowerCase() === ROLES.ISSUER_ROLE.toLowerCase()) {
          const block = await web3.eth.getBlock(event.blockNumber);
          const timestamp = parseInt(block.timestamp);
          
          issuersMap.set(account.toLowerCase(), {
            address: account,
            dateAdded: new Date(timestamp * 1000).toISOString(),
            timestamp: timestamp,
            isActive: true,
            blockNumber: event.blockNumber,
            isDeployer: false
          });
          console.log('[getAllIssuers] Added issuer from event:', account);
        }
      } catch (err) {
        console.warn('[getAllIssuers] Error processing RoleGranted event:', err);
      }
    }

    // Also check for issuers who issued diplomas (they must have ISSUER_ROLE)
    // This catches accounts that got the role from the constructor
    const diplomaEvents = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
      fromBlock: 0,
      toBlock: 'latest'
    });

    // Get unique issuer addresses from diploma issuances
    const issuerAddresses = new Set();
    for (const event of diplomaEvents) {
      const txHash = event.transactionHash;
      try {
        const tx = await web3.eth.getTransaction(txHash);
        issuerAddresses.add(tx.from.toLowerCase());
      } catch (err) {
        console.warn(`Failed to get transaction ${txHash}:`, err);
      }
    }

    // For each issuer address, check if they still have the role
    for (const issuerAddress of issuerAddresses) {
      // Check if this address currently has ISSUER_ROLE
      const hasRole = await checkUserRole(diplomaManagerContract, issuerAddress, ROLES.ISSUER_ROLE);
      
      console.log(`Checking issuer ${issuerAddress}: hasRole = ${hasRole}`);
      
      if (hasRole) {
        // Find the first diploma issued by this address
        let firstDiplomaBlock = null;
        let firstDiplomaTimestamp = Date.now() / 1000;
        
        for (const event of diplomaEvents) {
          try {
            const tx = await web3.eth.getTransaction(event.transactionHash);
            if (tx.from.toLowerCase() === issuerAddress) {
              if (!firstDiplomaBlock || event.blockNumber < firstDiplomaBlock) {
                firstDiplomaBlock = event.blockNumber;
                const block = await web3.eth.getBlock(event.blockNumber);
                firstDiplomaTimestamp = parseInt(block.timestamp);
              }
            }
          } catch (err) {
            console.warn(`Error processing diploma event:`, err);
          }
        }

        // If issuer already in map (e.g., deployer), update with more accurate timestamp
        if (issuersMap.has(issuerAddress)) {
          const existingIssuer = issuersMap.get(issuerAddress);
          // Only update if we found an earlier timestamp or if current one is placeholder
          if (existingIssuer.timestamp === 0 || firstDiplomaTimestamp < existingIssuer.timestamp) {
            console.log(`Updating issuer ${issuerAddress} with diploma issuance timestamp`);
            existingIssuer.dateAdded = new Date(firstDiplomaTimestamp * 1000).toISOString();
            existingIssuer.timestamp = firstDiplomaTimestamp;
            existingIssuer.blockNumber = firstDiplomaBlock || 0;
          }
        } else {
          // Add new issuer
          console.log(`Adding issuer ${issuerAddress} to list`);
          
          issuersMap.set(issuerAddress, {
            address: issuerAddress,
            dateAdded: new Date(firstDiplomaTimestamp * 1000).toISOString(),
            timestamp: firstDiplomaTimestamp,
            isActive: true,
            blockNumber: firstDiplomaBlock || 0,
            isDeployer: false
          });
        }
      }
    }

    // Fetch all RoleRevoked events for ISSUER_ROLE
    let revokedEvents = [];
    try {
      revokedEvents = await diplomaManagerContract.getPastEvents('RoleRevoked', {
        fromBlock: 0,
        toBlock: 'latest',
        filter: {
          role: ROLES.ISSUER_ROLE
        }
      });
      console.log('[getAllIssuers] Found', revokedEvents.length, 'RoleRevoked events for ISSUER_ROLE');
    } catch (err) {
      console.warn('[getAllIssuers] Error fetching RoleRevoked events, trying without filter:', err);
      try {
        const allRevokedEvents = await diplomaManagerContract.getPastEvents('RoleRevoked', {
          fromBlock: 0,
          toBlock: 'latest'
        });
        revokedEvents = allRevokedEvents.filter(event => {
          const eventRole = event.returnValues.role;
          return eventRole && eventRole.toLowerCase() === ROLES.ISSUER_ROLE.toLowerCase();
        });
      } catch (fallbackErr) {
        console.error('[getAllIssuers] Error fetching RoleRevoked events (fallback also failed):', fallbackErr);
      }
    }

    // Process revoked events
    for (const event of revokedEvents) {
      try {
        const { account, role } = event.returnValues;
        if (role && role.toLowerCase() === ROLES.ISSUER_ROLE.toLowerCase()) {
          const addressLower = account.toLowerCase();
          
          if (issuersMap.has(addressLower)) {
            // If revoked, mark as inactive
            issuersMap.get(addressLower).isActive = false;
            console.log('[getAllIssuers] Marked issuer as inactive:', account);
          }
        }
      } catch (err) {
        console.warn('[getAllIssuers] Error processing RoleRevoked event:', err);
      }
    }

    // Final verification: Check all addresses in the map to ensure they still have the role
    console.log('[getAllIssuers] Verifying issuers still have ISSUER_ROLE...');
    const verifiedIssuers = [];
    for (const [address, issuerData] of issuersMap.entries()) {
      try {
        const hasRole = await checkUserRole(diplomaManagerContract, address, ROLES.ISSUER_ROLE);
        if (hasRole) {
          verifiedIssuers.push(issuerData);
          console.log('[getAllIssuers] Verified issuer:', address);
        } else {
          console.log('[getAllIssuers] Issuer no longer has role (removed):', address);
        }
      } catch (err) {
        console.warn('[getAllIssuers] Error verifying issuer role for', address, ':', err);
        // Include anyway if we can't verify (might be a temporary network issue)
        verifiedIssuers.push(issuerData);
      }
    }

    // Convert to array and sort by date added
    // Deployers (timestamp 0) go first, then sort by timestamp (newest first)
    const issuers = verifiedIssuers
      .sort((a, b) => {
        // Deployers always first
        if (a.isDeployer && !b.isDeployer) return -1;
        if (!a.isDeployer && b.isDeployer) return 1;
        
        // Then sort by timestamp (newest first)
        return b.timestamp - a.timestamp;
      });

    console.log(`[getAllIssuers] Found ${issuers.length} total verified issuers`);
    return issuers;
  } catch (error) {
    console.error('Error fetching issuers from events:', error);
    return [];
  }
};

