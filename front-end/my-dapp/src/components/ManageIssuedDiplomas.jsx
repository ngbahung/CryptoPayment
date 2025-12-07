import React, { useState, useEffect } from 'react';
import { formatTokenAmount } from '../utils/contractHelpers';
import { fetchMetadataWithCache } from '../services/metadataCache';
import { getEtherscanUrl } from '../utils/constants';
import { 
  filterDiplomasBySearch, 
  filterDiplomasByDateRange, 
  filterDiplomasByValidity 
} from '../utils/diplomaFilters';

const ManageIssuedDiplomas = ({ 
  account,
  isIssuer,
  getIssuedDiplomas,
  revokeDiploma,
  isCorrectNetwork,
  diplomaManagerContract,
  web3
}) => {
  const [diplomas, setDiplomas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedDiploma, setSelectedDiploma] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [validityFilter, setValidityFilter] = useState('all'); // 'all', 'valid', 'revoked'
  
  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    valid: 0,
    revoked: 0
  });

  // Load issued diplomas
  const loadIssuedDiplomas = async () => {
    if (!account || !isCorrectNetwork || !diplomaManagerContract) return;

    try {
      setLoading(true);
      setError('');

      // Get all DiplomaIssued events where the issuer is the current account
      const events = await diplomaManagerContract.getPastEvents('DiplomaIssued', {
        fromBlock: 0,
        toBlock: 'latest'
      });

      // Filter events to only include diplomas issued by this account
      // Note: We need to check the transaction sender, not the recipient
      const diplomaPromises = events.map(async (event) => {
        const { tokenId, recipient, metadataURI, timestamp } = event.returnValues;
        const txHash = event.transactionHash;
        
        // Get transaction to check who sent it (the issuer)
        let tx = null;
        try {
          if (web3 && web3.eth) {
            // Use web3 instance if available
            tx = await web3.eth.getTransaction(txHash);
          } else if (diplomaManagerContract && diplomaManagerContract._requestManager && diplomaManagerContract._requestManager.provider) {
            // Fallback to contract's provider
            tx = await diplomaManagerContract._requestManager.provider.eth.getTransaction(txHash);
          } else {
            console.warn('Cannot access web3 provider to get transaction');
            // If we can't get transaction, we'll include all diplomas (less secure but won't crash)
            // In production, you might want to filter differently or require web3
          }
        } catch (err) {
          console.error(`Error getting transaction ${txHash}:`, err);
          // Continue processing even if we can't get transaction
        }
        
        // If we got the transaction, filter by issuer
        if (tx && tx.from.toLowerCase() !== account.toLowerCase()) {
          return null; // Skip diplomas not issued by this account
        }
        
        // If we couldn't get transaction, include it (might be issued by this account)

        try {
          // Get current diploma info
          const info = await diplomaManagerContract.methods.getDiplomaInfo(tokenId).call();
          
          // Fetch metadata
          let metadata = null;
          try {
            metadata = await fetchMetadataWithCache(metadataURI);
          } catch (err) {
            console.warn(`Failed to fetch metadata for token ${tokenId}:`, err);
          }

          return {
            tokenId: tokenId.toString(),
            recipient,
            metadataURI,
            timestamp: timestamp.toString(),
            issueDate: new Date(parseInt(timestamp) * 1000).toISOString().split('T')[0],
            isValid: info.isValid,
            txHash,
            metadata,
            studentName: metadata?.attributes?.find(a => a.trait_type === 'Recipient')?.value || 'N/A',
            courseName: metadata?.attributes?.find(a => a.trait_type === 'Course')?.value || 'N/A',
            institution: metadata?.attributes?.find(a => a.trait_type === 'Institution')?.value || 'N/A',
            diplomaId: metadata?.attributes?.find(a => a.trait_type === 'Diploma ID')?.value || 'N/A',
          };
        } catch (err) {
          console.error(`Error loading diploma ${tokenId}:`, err);
          return null;
        }
      });

      const diplomasData = (await Promise.all(diplomaPromises)).filter(d => d !== null);
      
      // Sort by timestamp (newest first)
      diplomasData.sort((a, b) => parseInt(b.timestamp) - parseInt(a.timestamp));
      
      setDiplomas(diplomasData);
      
      // Calculate statistics
      const validCount = diplomasData.filter(d => d.isValid).length;
      const revokedCount = diplomasData.filter(d => !d.isValid).length;
      
      setStats({
        total: diplomasData.length,
        valid: validCount,
        revoked: revokedCount
      });

    } catch (err) {
      console.error('Error loading issued diplomas:', err);
      setError('Failed to load issued diplomas: ' + err.message);
    } finally {
      setLoading(false);
    }
<<<<<<< Updated upstream
<<<<<<< Updated upstream
<<<<<<< Updated upstream
  };
=======
  }, [account, isCorrectNetwork, diplomaManagerContract, web3]);
>>>>>>> Stashed changes
=======
  }, [account, isCorrectNetwork, diplomaManagerContract, web3]);
>>>>>>> Stashed changes
=======
  }, [account, isCorrectNetwork, diplomaManagerContract, web3]);
>>>>>>> Stashed changes

  useEffect(() => {
    if (isIssuer && isCorrectNetwork) {
      loadIssuedDiplomas();
    }
  }, [account, isIssuer, isCorrectNetwork, diplomaManagerContract]);

  const handleRevoke = async (tokenId) => {
    if (!window.confirm('Are you sure you want to revoke this diploma? This action cannot be undone.')) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');

      await revokeDiploma(tokenId);
      
      setSuccess(`Diploma #${tokenId} has been revoked successfully`);
      
      // Reload diplomas
      await loadIssuedDiplomas();
      
      // Close details modal if open
      if (selectedDiploma?.tokenId === tokenId) {
        setShowDetails(false);
        setSelectedDiploma(null);
      }

    } catch (err) {
      console.error('Error revoking diploma:', err);
      setError('Failed to revoke diploma: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (diploma) => {
    setSelectedDiploma(diploma);
    setShowDetails(true);
  };

  const handleCloseDetails = () => {
    setShowDetails(false);
    setSelectedDiploma(null);
  };

  // Apply filters
  let filteredDiplomas = diplomas;
  
  if (searchQuery) {
    filteredDiplomas = filterDiplomasBySearch(filteredDiplomas, searchQuery);
  }
  
  if (startDate || endDate) {
    filteredDiplomas = filterDiplomasByDateRange(filteredDiplomas, startDate, endDate);
  }
  
  if (validityFilter !== 'all') {
    filteredDiplomas = filterDiplomasByValidity(filteredDiplomas, validityFilter);
  }

  if (!isCorrectNetwork) {
    return (
      <div className="manage-issued-diplomas">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to manage diplomas</p>
        </div>
      </div>
    );
  }

  if (!isIssuer) {
    return (
      <div className="manage-issued-diplomas">
        <div className="alert alert-error">
          <h3>Access Denied - ISSUER_ROLE Required</h3>
          <p>You do not have the ISSUER_ROLE required to manage issued diplomas.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="manage-issued-diplomas">
      <div className="issuer-badge-container">
        <span className="issuer-badge">✓ Authorized Issuer</span>
      </div>
      
      <h2>Manage Issued Diplomas</h2>
      <p className="section-description">
        View and manage all diplomas you have issued
      </p>

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-content">
            <div className="stat-label">Total Issued</div>
            <div className="stat-value">{stats.total}</div>
          </div>
        </div>
        <div className="stat-card valid">
          <div className="stat-content">
            <div className="stat-label">Valid</div>
            <div className="stat-value">{stats.valid}</div>
          </div>
        </div>
        <div className="stat-card revoked">
          <div className="stat-content">
            <div className="stat-label">Revoked</div>
            <div className="stat-value">{stats.revoked}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <label htmlFor="search">Search</label>
          <input
            type="text"
            id="search"
            placeholder="Search by name, course, institution, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="filter-row">
          <div className="filter-group">
            <label htmlFor="startDate">From Date</label>
            <input
              type="date"
              id="startDate"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="endDate">To Date</label>
            <input
              type="date"
              id="endDate"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="validity">Status</label>
            <select
              id="validity"
              value={validityFilter}
              onChange={(e) => setValidityFilter(e.target.value)}
              disabled={loading}
            >
              <option value="all">All</option>
              <option value="valid">Valid Only</option>
              <option value="revoked">Revoked Only</option>
            </select>
          </div>

          <div className="filter-group">
            <label>&nbsp;</label>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearchQuery('');
                setStartDate('');
                setEndDate('');
                setValidityFilter('all');
              }}
              disabled={loading}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="loading-state">
          <span className="spinner"></span>
          <p>Loading diplomas...</p>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="alert alert-error">
          <p>{error}</p>
        </div>
      )}

      {/* Success Display */}
      {success && (
        <div className="alert alert-success">
          <p>{success}</p>
        </div>
      )}

      {/* Diplomas List */}
      {!loading && diplomas.length === 0 && (
        <div className="empty-state">
          <p>You haven't issued any diplomas yet.</p>
        </div>
      )}

      {!loading && diplomas.length > 0 && (
        <>
          <div className="results-info">
            <p>Showing {filteredDiplomas.length} of {diplomas.length} diplomas</p>
          </div>

          <div className="diplomas-grid">
            {filteredDiplomas.map((diploma) => (
              <div key={diploma.tokenId} className={`diploma-card ${!diploma.isValid ? 'revoked' : ''}`}>
                <div className="diploma-header">
                  <div className="diploma-id">
                    <span className="label">Token ID:</span>
                    <span className="value">#{diploma.tokenId}</span>
                  </div>
                  <div className={`status-badge ${diploma.isValid ? 'valid' : 'revoked'}`}>
                    {diploma.isValid ? '✓ Valid' : '✗ Revoked'}
                  </div>
                </div>

                <div className="diploma-body">
                  <div className="diploma-field">
                    <span className="field-label">Student:</span>
                    <span className="field-value">{diploma.studentName}</span>
                  </div>
                  <div className="diploma-field">
                    <span className="field-label">Course:</span>
                    <span className="field-value">{diploma.courseName}</span>
                  </div>
                  <div className="diploma-field">
                    <span className="field-label">Institution:</span>
                    <span className="field-value">{diploma.institution}</span>
                  </div>
                  <div className="diploma-field">
                    <span className="field-label">Diploma ID:</span>
                    <span className="field-value">{diploma.diplomaId}</span>
                  </div>
                  <div className="diploma-field">
                    <span className="field-label">Issue Date:</span>
                    <span className="field-value">{diploma.issueDate}</span>
                  </div>
                  <div className="diploma-field">
                    <span className="field-label">Recipient:</span>
                    <span className="field-value address">
                      {diploma.recipient.slice(0, 6)}...{diploma.recipient.slice(-4)}
                    </span>
                  </div>
                </div>

                <div className="diploma-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleViewDetails(diploma)}
                  >
                    View Details
                  </button>
                  {diploma.isValid && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRevoke(diploma.tokenId)}
                      disabled={loading}
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Details Modal */}
      {showDetails && selectedDiploma && (
        <div className="modal-overlay" onClick={handleCloseDetails}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Diploma Details - Token #{selectedDiploma.tokenId}</h3>
              <button className="modal-close" onClick={handleCloseDetails}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="detail-section">
                <h4>Basic Information</h4>
                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">Token ID:</span>
                    <span className="detail-value">#{selectedDiploma.tokenId}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Status:</span>
                    <span className={`detail-value ${selectedDiploma.isValid ? 'valid' : 'revoked'}`}>
                      {selectedDiploma.isValid ? '✓ Valid' : '✗ Revoked'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Student Name:</span>
                    <span className="detail-value">{selectedDiploma.studentName}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Course:</span>
                    <span className="detail-value">{selectedDiploma.courseName}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Institution:</span>
                    <span className="detail-value">{selectedDiploma.institution}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Diploma ID:</span>
                    <span className="detail-value">{selectedDiploma.diplomaId}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Issue Date:</span>
                    <span className="detail-value">{selectedDiploma.issueDate}</span>
                  </div>
                </div>
              </div>

              <div className="detail-section">
                <h4>Blockchain Information</h4>
                <div className="detail-grid">
                  <div className="detail-item full-width">
                    <span className="detail-label">Recipient Address:</span>
                    <span className="detail-value address">{selectedDiploma.recipient}</span>
                  </div>
                  <div className="detail-item full-width">
                    <span className="detail-label">Metadata URI:</span>
                    <span className="detail-value uri">{selectedDiploma.metadataURI}</span>
                  </div>
                  <div className="detail-item full-width">
                    <span className="detail-label">Transaction:</span>
                    <a 
                      href={getEtherscanUrl(selectedDiploma.txHash, 'tx')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="detail-link"
                    >
                      View on Etherscan
                    </a>
                  </div>
                </div>
              </div>

              {selectedDiploma.isValid && (
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      handleCloseDetails();
                      handleRevoke(selectedDiploma.tokenId);
                    }}
                    disabled={loading}
                  >
                    Revoke This Diploma
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageIssuedDiplomas;

