import { useState, useEffect, useCallback } from 'react';
import { getUserRoles } from '../utils/roleHelpers';

/**
 * Hook to manage user roles from the DiplomaManager contract
 * @param {Contract} diplomaManagerContract - DiplomaManager contract instance
 * @param {string} account - User's wallet address
 * @returns {Object} Role information and loading state
 */
const useRoles = (diplomaManagerContract, account) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isIssuer, setIsIssuer] = useState(false);
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Fetch roles from the contract
   */
  const fetchRoles = useCallback(async () => {
    if (!diplomaManagerContract || !account) {
      setIsAdmin(false);
      setIsIssuer(false);
      setRoles([]);
      setRolesLoading(false);
      return;
    }

    try {
      setRolesLoading(true);
      setError(null);

      const userRoles = await getUserRoles(diplomaManagerContract, account);
      
      setIsAdmin(userRoles.isAdmin);
      setIsIssuer(userRoles.isIssuer);
      setRoles(userRoles.roles);
    } catch (err) {
      console.error('Error fetching roles:', err);
      setError(err.message || 'Failed to fetch roles');
      setIsAdmin(false);
      setIsIssuer(false);
      setRoles([]);
    } finally {
      setRolesLoading(false);
    }
  }, [diplomaManagerContract, account]);

  /**
   * Refresh roles (useful after role changes)
   */
  const refreshRoles = useCallback(() => {
    fetchRoles();
  }, [fetchRoles]);

  // Fetch roles when contract or account changes
  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  return {
    isAdmin,
    isIssuer,
    roles,
    rolesLoading,
    error,
    refreshRoles,
  };
};

export default useRoles;

