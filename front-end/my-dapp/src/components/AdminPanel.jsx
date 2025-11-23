import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import { formatTokenAmount, parseTokenAmount } from '../utils/contractHelpers';
import { getEtherscanUrl } from '../utils/constants';

const AdminPanel = ({ 
  account,
  isAdmin,
  setIssuancePrice,
  getIssuancePrice,
  addIssuer,
  removeIssuer,
  revokeDiploma,
  isCorrectNetwork
}) => {
  const [activeSection, setActiveSection] = useState('pricing');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [txHash, setTxHash] = useState('');

  // Pricing state
  const [currentPrice, setCurrentPrice] = useState('0');
  const [newPrice, setNewPrice] = useState('');

  // Issuer management state
  const [issuerAddress, setIssuerAddress] = useState('');

  // Revoke diploma state
  const [revokeTokenId, setRevokeTokenId] = useState('');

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
    } catch (err) {
      console.error('Error revoking diploma:', err);
      setError(err.message || 'Failed to revoke diploma');
    } finally {
      setLoading(false);
    }
  };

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
      </div>

      <div className="admin-content">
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

