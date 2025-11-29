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
export const getAllIssuers = async (diplomaManagerContract) => {
  if (!diplomaManagerContract) {
    return [];
  }

  try {
    // Build a map of issuers
    const issuersMap = new Map();

    // Fetch all RoleGranted events for ISSUER_ROLE
    const grantedEvents = await diplomaManagerContract.getPastEvents('RoleGranted', {
      fromBlock: 0,
      toBlock: 'latest',
      filter: {
        role: ROLES.ISSUER_ROLE
      }
    });

    // Process granted events
    for (const event of grantedEvents) {
      const { account } = event.returnValues;
      const block = await diplomaManagerContract._requestManager.provider.eth.getBlock(event.blockNumber);
      const timestamp = parseInt(block.timestamp);
      
      issuersMap.set(account.toLowerCase(), {
        address: account,
        dateAdded: new Date(timestamp * 1000).toISOString(),
        timestamp: timestamp,
        isActive: true,
        blockNumber: event.blockNumber
      });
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
        const tx = await diplomaManagerContract._requestManager.provider.eth.getTransaction(txHash);
        issuerAddresses.add(tx.from.toLowerCase());
      } catch (err) {
        console.warn(`Failed to get transaction ${txHash}:`, err);
      }
    }

    // For each issuer address, check if they still have the role
    for (const issuerAddress of issuerAddresses) {
      if (!issuersMap.has(issuerAddress)) {
        // Check if this address currently has ISSUER_ROLE
        const hasRole = await checkUserRole(diplomaManagerContract, issuerAddress, ROLES.ISSUER_ROLE);
        
        console.log(`Checking issuer ${issuerAddress}: hasRole = ${hasRole}`);
        
        if (hasRole) {
          // Find the first diploma issued by this address
          let firstDiplomaBlock = null;
          let firstDiplomaTimestamp = Date.now() / 1000;
          
          for (const event of diplomaEvents) {
            try {
              const tx = await diplomaManagerContract._requestManager.provider.eth.getTransaction(event.transactionHash);
              if (tx.from.toLowerCase() === issuerAddress) {
                if (!firstDiplomaBlock || event.blockNumber < firstDiplomaBlock) {
                  firstDiplomaBlock = event.blockNumber;
                  const block = await diplomaManagerContract._requestManager.provider.eth.getBlock(event.blockNumber);
                  firstDiplomaTimestamp = parseInt(block.timestamp);
                }
              }
            } catch (err) {
              console.warn(`Error processing diploma event:`, err);
            }
          }

          console.log(`Adding issuer ${issuerAddress} to list`);
          
          issuersMap.set(issuerAddress, {
            address: issuerAddress,
            dateAdded: new Date(firstDiplomaTimestamp * 1000).toISOString(),
            timestamp: firstDiplomaTimestamp,
            isActive: true,
            blockNumber: firstDiplomaBlock || 0
          });
        }
      }
    }

    // Fetch all RoleRevoked events for ISSUER_ROLE
    const revokedEvents = await diplomaManagerContract.getPastEvents('RoleRevoked', {
      fromBlock: 0,
      toBlock: 'latest',
      filter: {
        role: ROLES.ISSUER_ROLE
      }
    });

    // Process revoked events
    for (const event of revokedEvents) {
      const { account } = event.returnValues;
      const addressLower = account.toLowerCase();
      
      if (issuersMap.has(addressLower)) {
        // If revoked, mark as inactive
        issuersMap.get(addressLower).isActive = false;
      }
    }

    // Convert map to array and sort by date added (newest first)
    const issuers = Array.from(issuersMap.values())
      .sort((a, b) => b.timestamp - a.timestamp);

    return issuers;
  } catch (error) {
    console.error('Error fetching issuers from events:', error);
    return [];
  }
};

