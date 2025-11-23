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

