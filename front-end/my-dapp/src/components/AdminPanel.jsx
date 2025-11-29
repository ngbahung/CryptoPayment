import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Web3 from 'web3';
import { formatTokenAmount, parseTokenAmount } from '../utils/contractHelpers';
import { getEtherscanUrl, getEtherscanTokenUrl } from '../utils/constants';
import { getIpfsUrl } from '../services/ipfsService';
import { exportDiplomasToCSV, getExportSummary } from '../utils/csvExport';
import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';
import { 
  applyAllFilters, 
  extractUniqueValues, 
  createEmptyFilters,
  getActiveFilterCount 
} from '../utils/diplomaFilters';

const AdminPanel = ({ 
  account,
  isAdmin,
  setIssuancePrice,
  getIssuancePrice,
  addIssuer,
  removeIssuer,
  revokeDiploma,
  getAllDiplomas,
  transferEDUTokens,
  getEDUBalance,
  isCorrectNetwork
}) => {
  const [activeSection, setActiveSection] = useState('distribute');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [txHash, setTxHash] = useState('');

  // Pricing state
  const [currentPrice, setCurrentPrice] = useState('0');
  const [newPrice, setNewPrice] = useState('');

  // Issuer management state
  const [issuerAddress, setIssuerAddress] = useState('');

  // Token distribution state
  const [studentWalletAddress, setStudentWalletAddress] = useState('');
  const [tokenAmount, setTokenAmount] = useState('');
  const [adminBalance, setAdminBalance] = useState('0');

  // Revoke diploma state
  const [revokeTokenId, setRevokeTokenId] = useState('');

  // Diploma management state
  const [allDiplomas, setAllDiplomas] = useState([]);
  const [diplomasLoading, setDiplomasLoading] = useState(false);
  const [diplomasProgress, setDiplomasProgress] = useState(0);
  const [diplomasError, setDiplomasError] = useState('');
  const [filters, setFilters] = useState(createEmptyFilters());
  const [showFilters, setShowFilters] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Fetch current price
  useEffect(() => {
    const fetchPrice = async () => {
      if (!isCorrectNetwork) return;
      
      try {
        const price = await getIssuancePrice();
        setCurrentPrice(formatTokenAmount(price));
      } catch (err) {
        console.error('Error fetching price:', err);
      }
    };

    fetchPrice();
  }, [getIssuancePrice, isCorrectNetwork]);

  // Fetch admin balance
  useEffect(() => {
    const fetchBalance = async () => {
      if (!account || !isCorrectNetwork || !getEDUBalance) return;
      
      try {
        const balance = await getEDUBalance(account);
        setAdminBalance(formatTokenAmount(balance));
      } catch (err) {
        console.error('Error fetching admin balance:', err);
      }
    };

    fetchBalance();
    // Refresh balance every 10 seconds
    const interval = setInterval(fetchBalance, 10000);
    return () => clearInterval(interval);
  }, [account, getEDUBalance, isCorrectNetwork]);

  const resetMessages = () => {
    setError('');
    setSuccess('');
    setTxHash('');
  };

  const handleSetPrice = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!newPrice || parseFloat(newPrice) <= 0) {
      setError('Please enter a valid price');
      return;
    }

    setLoading(true);

    try {
      const priceInWei = parseTokenAmount(newPrice);
      const receipt = await setIssuancePrice(priceInWei);
      
      setTxHash(receipt.transactionHash);
      setSuccess(`Issuance price updated to ${newPrice} EDU`);
      setNewPrice('');
      
      // Refresh current price
      const updatedPrice = await getIssuancePrice();
      setCurrentPrice(formatTokenAmount(updatedPrice));
    } catch (err) {
      console.error('Error setting price:', err);
      setError(err.message || 'Failed to update price');
    } finally {
      setLoading(false);
    }
  };

  const handleAddIssuer = async (e) => {
    e.preventDefault();
    resetMessages();

    const web3 = new Web3();
    if (!web3.utils.isAddress(issuerAddress)) {
      setError('Invalid address format');
      return;
    }

    setLoading(true);

    try {
      const receipt = await addIssuer(issuerAddress);
      
      setTxHash(receipt.transactionHash);
      setSuccess(`Successfully granted ISSUER_ROLE to ${issuerAddress}`);
      setIssuerAddress('');
    } catch (err) {
      console.error('Error adding issuer:', err);
      setError(err.message || 'Failed to add issuer');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveIssuer = async (e) => {
    e.preventDefault();
    resetMessages();

    const web3 = new Web3();
    if (!web3.utils.isAddress(issuerAddress)) {
      setError('Invalid address format');
      return;
    }

    setLoading(true);

    try {
      const receipt = await removeIssuer(issuerAddress);
      
      setTxHash(receipt.transactionHash);
      setSuccess(`Successfully revoked ISSUER_ROLE from ${issuerAddress}`);
      setIssuerAddress('');
    } catch (err) {
      console.error('Error removing issuer:', err);
      setError(err.message || 'Failed to remove issuer');
    } finally {
      setLoading(false);
    }
  };

  const handleTransferTokens = async (e) => {
    e.preventDefault();
    resetMessages();

    const web3 = new Web3();
    if (!web3.utils.isAddress(studentWalletAddress)) {
      setError('Invalid wallet address format');
      return;
    }

    if (!tokenAmount || parseFloat(tokenAmount) <= 0) {
      setError('Please enter a valid token amount');
      return;
    }

    const amountFloat = parseFloat(tokenAmount);
    const balanceFloat = parseFloat(adminBalance);

    if (balanceFloat < amountFloat) {
      setError(`Insufficient balance. You have ${balanceFloat.toFixed(2)} EDU but trying to transfer ${amountFloat} EDU`);
      return;
    }

    setLoading(true);

    try {
      const amountInWei = parseTokenAmount(tokenAmount);
      const receipt = await transferEDUTokens(studentWalletAddress, amountInWei);
      
      setTxHash(receipt.transactionHash);
      setSuccess(`Successfully transferred ${tokenAmount} EDU tokens to ${studentWalletAddress.slice(0, 6)}...${studentWalletAddress.slice(-4)}`);
      setStudentWalletAddress('');
      setTokenAmount('');
      
      // Refresh admin balance
      if (getEDUBalance) {
        const balance = await getEDUBalance(account);
        setAdminBalance(formatTokenAmount(balance));
      }
    } catch (err) {
      console.error('Error transferring tokens:', err);
      setError(err.message || 'Failed to transfer tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeDiploma = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!revokeTokenId || parseInt(revokeTokenId) <= 0) {
      setError('Please enter a valid token ID');
      return;
    }

    setLoading(true);

    try {
      const receipt = await revokeDiploma(parseInt(revokeTokenId));
      
      setTxHash(receipt.transactionHash);
      setSuccess(`Successfully revoked diploma #${revokeTokenId}`);
      setRevokeTokenId('');
      
      // Refresh diplomas if we're on that section
      if (activeSection === 'diplomas') {
        fetchedSectionRef.current = null;
        fetchAllDiplomas();
      }
    } catch (err) {
      console.error('Error revoking diploma:', err);
      setError(err.message || 'Failed to revoke diploma');
    } finally {
      setLoading(false);
    }
  };

  // Ref to track if fetch is in progress to prevent multiple simultaneous fetches
  const isFetchingRef = React.useRef(false);

  // Fetch all diplomas
  const fetchAllDiplomas = useCallback(async () => {
    if (!getAllDiplomas || isFetchingRef.current) return;

    isFetchingRef.current = true;
    setDiplomasLoading(true);
    setDiplomasError('');
    setDiplomasProgress(0);

    try {
      // Throttle progress updates to reduce re-renders
      let lastProgressUpdate = 0;
      const progressUpdateInterval = 500; // Update at most every 500ms to reduce re-renders
      let rafId = null;

      const diplomas = await getAllDiplomas((progress) => {
        const now = Date.now();
        // Update immediately on 100% or if enough time has passed
        if (progress === 100) {
          if (rafId) cancelAnimationFrame(rafId);
          setDiplomasProgress(progress);
        } else if (now - lastProgressUpdate >= progressUpdateInterval) {
          // Use requestAnimationFrame to batch updates with browser's paint cycle
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(() => {
            setDiplomasProgress(progress);
            lastProgressUpdate = now;
          });
        }
      });

      setAllDiplomas(diplomas);
      setDiplomasProgress(100);
    } catch (err) {
      console.error('Error fetching diplomas:', err);
      setDiplomasError(err.message || 'Failed to fetch diplomas');
    } finally {
      setDiplomasLoading(false);
      isFetchingRef.current = false;
    }
  }, [getAllDiplomas]);

  // Track if we've fetched for current section to prevent multiple fetches
  const fetchedSectionRef = React.useRef(null);
  
  // Fetch diplomas when section becomes active (only once per section activation)
  useEffect(() => {
    // Reset when switching away from diplomas section
    if (activeSection !== 'diplomas') {
      fetchedSectionRef.current = null;
      return;
    }

    // Only fetch once when entering diplomas section, and only if not already loading/fetching
    if (activeSection === 'diplomas' && 
        fetchedSectionRef.current !== 'diplomas' &&
        !diplomasLoading && 
        !isFetchingRef.current) {
      // Check if we have data - if not, fetch
      if (allDiplomas.length === 0) {
        fetchedSectionRef.current = 'diplomas';
        fetchAllDiplomas();
      } else {
        // Mark as fetched even if we already have data
        fetchedSectionRef.current = 'diplomas';
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]); // Only depend on activeSection to prevent infinite loops

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, searchQuery: searchDebounce }));
      setCurrentPage(1); // Reset to first page on search
    }, 300);

    return () => clearTimeout(timer);
  }, [searchDebounce]);

  // Apply filters and get filtered diplomas
  const filteredDiplomas = useMemo(() => {
    return applyAllFilters(allDiplomas, filters);
  }, [allDiplomas, filters]);

  // Paginate filtered diplomas
  const paginatedDiplomas = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredDiplomas.slice(startIndex, endIndex);
  }, [filteredDiplomas, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredDiplomas.length / itemsPerPage);

  // Get unique institutions and courses for filters
  const uniqueInstitutions = useMemo(() => extractUniqueValues(allDiplomas, 'institution'), [allDiplomas]);
  const uniqueCourses = useMemo(() => extractUniqueValues(allDiplomas, 'course'), [allDiplomas]);

  // Filter handlers
  const handleSearchChange = (e) => {
    setSearchDebounce(e.target.value);
  };

  const handleClearSearch = () => {
    setSearchDebounce('');
    setFilters(prev => ({ ...prev, searchQuery: '' }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters(createEmptyFilters());
    setSearchDebounce('');
    setCurrentPage(1);
  };

  const handleRemoveFilter = (key, value = null) => {
    if (key === 'institutions' || key === 'courses') {
      setFilters(prev => ({
        ...prev,
        [key]: prev[key].filter(item => item !== value)
      }));
    } else {
      setFilters(prev => ({ ...prev, [key]: key === 'validityFilter' ? 'all' : null }));
    }
    setCurrentPage(1);
  };

  const handleExportCSV = () => {
    if (filteredDiplomas.length === 0) {
      setError('No diplomas to export');
      return;
    }

    const success = exportDiplomasToCSV(filteredDiplomas);
    if (success) {
      const summary = getExportSummary(filteredDiplomas);
      setSuccess(`Exported ${summary.total} diplomas to CSV (${summary.valid} valid, ${summary.revoked} revoked)`);
    } else {
      setError('Failed to export diplomas');
    }
  };

  const activeFilterCount = getActiveFilterCount(filters);

  if (!isCorrectNetwork) {
    return (
      <div className="admin-panel">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to access admin functions</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-panel">
        <div className="alert alert-error">
          <h3>Access Denied</h3>
          <p>You do not have ADMIN_ROLE. This section is only accessible to system administrators.</p>
          <p className="access-info">
            If you believe you should have admin access, please contact the system owner to grant you the ADMIN_ROLE.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel">
      <h2>Admin Panel</h2>
      <p className="section-description">
        Manage system settings, authorized issuers, and diplomas
      </p>

      <div className="admin-nav">
        <button
          className={`admin-nav-btn ${activeSection === 'distribute' ? 'active' : ''}`}
          onClick={() => setActiveSection('distribute')}
        >
          Distribute Tokens
        </button>
        <button
          className={`admin-nav-btn ${activeSection === 'pricing' ? 'active' : ''}`}
          onClick={() => setActiveSection('pricing')}
        >
          Pricing
        </button>
        <button
          className={`admin-nav-btn ${activeSection === 'issuers' ? 'active' : ''}`}
          onClick={() => setActiveSection('issuers')}
        >
          Manage Issuers
        </button>
        <button
          className={`admin-nav-btn ${activeSection === 'revoke' ? 'active' : ''}`}
          onClick={() => setActiveSection('revoke')}
        >
          Revoke Diplomas
        </button>
        <button
          className={`admin-nav-btn ${activeSection === 'diplomas' ? 'active' : ''}`}
          onClick={() => setActiveSection('diplomas')}
        >
          Manage Diplomas
        </button>
      </div>

      <div className="admin-content">
        {/* Token Distribution Section */}
        {activeSection === 'distribute' && (
          <div className="admin-section">
            <h3>Distribute EDU Tokens to Students</h3>
            <p className="section-info">
              Transfer EDU tokens from your admin wallet to student wallets. Students need EDU tokens to pay for diploma issuance.
            </p>

            <div className="current-balance-card">
              <span className="label">Your EDU Balance:</span>
              <span className="value">{parseFloat(adminBalance).toFixed(2)} EDU</span>
            </div>

            <form onSubmit={handleTransferTokens} className="admin-form">
              <div className="form-group">
                <label htmlFor="studentWalletAddress">Student Wallet Address *</label>
                <input
                  type="text"
                  id="studentWalletAddress"
                  value={studentWalletAddress}
                  onChange={(e) => setStudentWalletAddress(e.target.value)}
                  placeholder="0x..."
                  disabled={loading}
                  required
                />
                <small className="form-hint">
                  Enter the MetaMask wallet address of the student
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="tokenAmount">Token Amount (EDU) *</label>
                <input
                  type="number"
                  id="tokenAmount"
                  value={tokenAmount}
                  onChange={(e) => setTokenAmount(e.target.value)}
                  placeholder="Enter amount to transfer"
                  step="0.01"
                  min="0"
                  disabled={loading}
                  required
                />
                <small className="form-hint">
                  Recommended: Transfer enough tokens to cover diploma issuance fees (usually 100+ EDU)
                </small>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading || !studentWalletAddress || !tokenAmount}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Transferring...
                  </>
                ) : (
                  'Transfer EDU Tokens'
                )}
              </button>
            </form>
          </div>
        )}

        {/* Pricing Section */}
        {activeSection === 'pricing' && (
          <div className="admin-section">
            <h3>Issuance Pricing</h3>
            <div className="current-price-card">
              <span className="label">Current Price:</span>
              <span className="value">{parseFloat(currentPrice).toFixed(2)} EDU</span>
            </div>

            <form onSubmit={handleSetPrice} className="admin-form">
              <div className="form-group">
                <label htmlFor="newPrice">New Issuance Price (EDU)</label>
                <input
                  type="number"
                  id="newPrice"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Enter new price"
                  step="0.01"
                  min="0"
                  disabled={loading}
                />
                <small className="form-hint">
                  This is the amount of EDU tokens required to issue a diploma
                </small>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading || !newPrice}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Updating...
                  </>
                ) : (
                  'Update Price'
                )}
              </button>
            </form>
          </div>
        )}

        {/* Issuer Management Section */}
        {activeSection === 'issuers' && (
          <div className="admin-section">
            <h3>Manage Issuers</h3>
            <p className="section-info">
              Grant or revoke ISSUER_ROLE to authorize institutions to issue diplomas
            </p>

            <form onSubmit={handleAddIssuer} className="admin-form">
              <div className="form-group">
                <label htmlFor="issuerAddress">Issuer Wallet Address</label>
                <input
                  type="text"
                  id="issuerAddress"
                  value={issuerAddress}
                  onChange={(e) => setIssuerAddress(e.target.value)}
                  placeholder="0x..."
                  disabled={loading}
                />
              </div>

              <div className="button-group">
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={loading || !issuerAddress}
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Processing...
                    </>
                  ) : (
                    'Add Issuer'
                  )}
                </button>

                <button 
                  type="button"
                  onClick={handleRemoveIssuer}
                  className="btn btn-danger"
                  disabled={loading || !issuerAddress}
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Processing...
                    </>
                  ) : (
                    'Remove Issuer'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Revoke Diploma Section */}
        {activeSection === 'revoke' && (
          <div className="admin-section">
            <h3>Revoke Diploma</h3>
            <p className="section-info warning-text">
              ⚠️ Warning: Revoking a diploma marks it as invalid. This action cannot be undone.
            </p>

            <form onSubmit={handleRevokeDiploma} className="admin-form">
              <div className="form-group">
                <label htmlFor="revokeTokenId">Diploma Token ID</label>
                <input
                  type="number"
                  id="revokeTokenId"
                  value={revokeTokenId}
                  onChange={(e) => setRevokeTokenId(e.target.value)}
                  placeholder="Enter token ID"
                  min="1"
                  disabled={loading}
                />
                <small className="form-hint">
                  The diploma will still exist as an NFT but will show as "Invalid" when verified
                </small>
              </div>

              <button 
                type="submit" 
                className="btn btn-danger"
                disabled={loading || !revokeTokenId}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Revoking...
                  </>
                ) : (
                  'Revoke Diploma'
                )}
              </button>
            </form>
          </div>
        )}

        {/* Manage Diplomas Section */}
        {activeSection === 'diplomas' && (
          <div className="admin-section diplomas-management">
            <h3>Manage All Diplomas</h3>
            <p className="section-info">
              Search, filter, and export all diplomas in the system
            </p>

            {/* Loading State */}
            {diplomasLoading && (
              <div className="diplomas-loading">
                <div className="loading-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${diplomasProgress}%` }}
                    />
                  </div>
                  <p>Loading diplomas... {diplomasProgress}%</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {diplomasError && !diplomasLoading && (
              <div className="alert alert-error">
                <p>{diplomasError}</p>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => {
                    fetchedSectionRef.current = null;
                    fetchAllDiplomas();
                  }}
                  disabled={diplomasLoading || isFetchingRef.current}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Search and Filter UI */}
            {!diplomasLoading && allDiplomas.length > 0 && (
              <>
                {/* Search Bar */}
                <div className="search-bar-container">
                  <div className="search-bar">
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Search by student name, diploma ID, course, or institution..."
                      value={searchDebounce}
                      onChange={handleSearchChange}
                    />
                    {searchDebounce && (
                      <button 
                        className="search-clear-btn"
                        onClick={handleClearSearch}
                        title="Clear search"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  
                  <div className="search-actions">
                    <button
                      className={`btn btn-secondary ${showFilters ? 'active' : ''}`}
                      onClick={() => setShowFilters(!showFilters)}
                    >
                      {showFilters ? 'Hide Filters' : 'Show Filters'}
                      {activeFilterCount > 0 && ` (${activeFilterCount})`}
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={handleExportCSV}
                      disabled={filteredDiplomas.length === 0}
                    >
                      Export CSV ({filteredDiplomas.length})
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        fetchedSectionRef.current = null;
                        fetchAllDiplomas();
                      }}
                      title="Refresh data"
                      disabled={diplomasLoading || isFetchingRef.current}
                    >
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Filter Panel */}
                {showFilters && (
                  <div className="filter-panel">
                    <div className="filter-row">
                      <div className="filter-group">
                        <label>Issue Date From:</label>
                        <input
                          type="date"
                          value={filters.startDate || ''}
                          onChange={(e) => handleFilterChange('startDate', e.target.value)}
                        />
                      </div>

                      <div className="filter-group">
                        <label>Issue Date To:</label>
                        <input
                          type="date"
                          value={filters.endDate || ''}
                          onChange={(e) => handleFilterChange('endDate', e.target.value)}
                        />
                      </div>

                      <div className="filter-group">
                        <label>Validity Status:</label>
                        <select
                          value={filters.validityFilter}
                          onChange={(e) => handleFilterChange('validityFilter', e.target.value)}
                        >
                          <option value="all">All</option>
                          <option value="valid">Valid Only</option>
                          <option value="revoked">Revoked Only</option>
                        </select>
                      </div>
                    </div>

                    <div className="filter-row">
                      <div className="filter-group">
                        <label>Institution:</label>
                        <select
                          multiple
                          value={filters.institutions}
                          onChange={(e) => {
                            const selected = Array.from(e.target.selectedOptions, option => option.value);
                            handleFilterChange('institutions', selected);
                          }}
                          size={Math.min(5, uniqueInstitutions.length || 1)}
                        >
                          {uniqueInstitutions.map(inst => (
                            <option key={inst} value={inst}>{inst}</option>
                          ))}
                        </select>
                      </div>

                      <div className="filter-group">
                        <label>Course:</label>
                        <select
                          multiple
                          value={filters.courses}
                          onChange={(e) => {
                            const selected = Array.from(e.target.selectedOptions, option => option.value);
                            handleFilterChange('courses', selected);
                          }}
                          size={Math.min(5, uniqueCourses.length || 1)}
                        >
                          {uniqueCourses.map(course => (
                            <option key={course} value={course}>{course}</option>
                          ))}
                        </select>
                      </div>

                      <div className="filter-group">
                        <label>Sort By:</label>
                        <select
                          value={filters.sortBy}
                          onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                        >
                          <option value="date">Issue Date</option>
                          <option value="name">Student Name</option>
                          <option value="course">Course</option>
                          <option value="institution">Institution</option>
                          <option value="tokenId">Token ID</option>
                        </select>
                        <button
                          className="sort-direction-btn"
                          onClick={() => handleFilterChange('sortDirection', filters.sortDirection === 'asc' ? 'desc' : 'asc')}
                          title={filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'}
                        >
                          {filters.sortDirection === 'asc' ? '↑' : '↓'}
                        </button>
                      </div>
                    </div>

                    <div className="filter-actions">
                      <button
                        className="btn btn-secondary"
                        onClick={handleClearFilters}
                      >
                        Clear All Filters
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Filters Display */}
                {activeFilterCount > 0 && (
                  <div className="active-filters">
                    <span className="active-filters-label">Active Filters:</span>
                    <div className="filter-chips">
                      {filters.searchQuery && (
                        <div className="filter-chip">
                          Search: "{filters.searchQuery}"
                          <button onClick={() => handleRemoveFilter('searchQuery')}>✕</button>
                        </div>
                      )}
                      {filters.startDate && (
                        <div className="filter-chip">
                          From: {filters.startDate}
                          <button onClick={() => handleRemoveFilter('startDate')}>✕</button>
                        </div>
                      )}
                      {filters.endDate && (
                        <div className="filter-chip">
                          To: {filters.endDate}
                          <button onClick={() => handleRemoveFilter('endDate')}>✕</button>
                        </div>
                      )}
                      {filters.validityFilter !== 'all' && (
                        <div className="filter-chip">
                          Status: {filters.validityFilter}
                          <button onClick={() => handleRemoveFilter('validityFilter')}>✕</button>
                        </div>
                      )}
                      {filters.institutions.map(inst => (
                        <div key={inst} className="filter-chip">
                          Institution: {inst}
                          <button onClick={() => handleRemoveFilter('institutions', inst)}>✕</button>
                        </div>
                      ))}
                      {filters.courses.map(course => (
                        <div key={course} className="filter-chip">
                          Course: {course}
                          <button onClick={() => handleRemoveFilter('courses', course)}>✕</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Results Count */}
                <div className="results-info">
                  <p>
                    Showing {filteredDiplomas.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, filteredDiplomas.length)} of {filteredDiplomas.length} diplomas
                    {allDiplomas.length !== filteredDiplomas.length && ` (filtered from ${allDiplomas.length} total)`}
                  </p>
                  <div className="items-per-page">
                    <label>Per page:</label>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                </div>

                {/* Diplomas Grid */}
                {filteredDiplomas.length === 0 ? (
                  <div className="empty-state">
                    <h3>No Diplomas Found</h3>
                    <p>No diplomas match your current filters. Try adjusting your search criteria.</p>
                  </div>
                ) : (
                  <>
                    <div className="diplomas-grid">
                      {paginatedDiplomas.map((diploma) => (
                        <div key={diploma.tokenId} className={`diploma-card ${!diploma.isValid ? 'revoked' : ''}`}>
                          {!diploma.isValid && (
                            <div className="revoked-badge">REVOKED</div>
                          )}
                          
                          <div className="diploma-header">
                            <h4>Diploma #{diploma.tokenId}</h4>
                            {diploma.isValid && <span className="valid-badge">Valid</span>}
                          </div>

                          {diploma.metadata ? (
                            <div className="diploma-content">
                              {diploma.metadata.image && (
                                <div className="diploma-image-small">
                                  <img 
                                    src={getIpfsUrl(diploma.metadata.image)} 
                                    alt="Diploma"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                    }}
                                  />
                                </div>
                              )}

                              <div className="diploma-details">
                                <div className="detail-item">
                                  <span className="detail-label">Student:</span>
                                  <span className="detail-value">{diploma.metadata.studentName}</span>
                                </div>
                                <div className="detail-item">
                                  <span className="detail-label">Course:</span>
                                  <span className="detail-value">{diploma.metadata.courseName}</span>
                                </div>
                                <div className="detail-item">
                                  <span className="detail-label">Institution:</span>
                                  <span className="detail-value">{diploma.metadata.institution}</span>
                                </div>
                                <div className="detail-item">
                                  <span className="detail-label">Issue Date:</span>
                                  <span className="detail-value">{diploma.metadata.issueDate}</span>
                                </div>
                                <div className="detail-item">
                                  <span className="detail-label">Diploma ID:</span>
                                  <span className="detail-value">{diploma.metadata.diplomaId}</span>
                                </div>
                                <div className="detail-item">
                                  <span className="detail-label">Owner:</span>
                                  <span className="detail-value address-short">
                                    {diploma.owner ? `${diploma.owner.slice(0, 6)}...${diploma.owner.slice(-4)}` : 'Unknown'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="diploma-content">
                              <p className="no-metadata">Metadata not available</p>
                            </div>
                          )}

                          <div className="diploma-footer">
                            <a 
                              href={getEtherscanTokenUrl(DiplomaManagerArtifact.address, diploma.tokenId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary btn-sm"
                            >
                              View on Etherscan
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="pagination">
                        <button
                          className="btn btn-secondary"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </button>
                        
                        <div className="pagination-info">
                          Page {currentPage} of {totalPages}
                        </div>
                        
                        <button
                          className="btn btn-secondary"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* Empty State - No diplomas issued yet */}
            {!diplomasLoading && !diplomasError && allDiplomas.length === 0 && (
              <div className="empty-state">
                <h3>No Diplomas Issued Yet</h3>
                <p>There are no diplomas in the system yet. Start by issuing your first diploma!</p>
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        {error && (
          <div className="alert alert-error">
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <p>{success}</p>
            {txHash && (
              <a 
                href={getEtherscanUrl(txHash, 'tx')}
                target="_blank"
                rel="noopener noreferrer"
                className="tx-link"
              >
                View Transaction
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanel;

