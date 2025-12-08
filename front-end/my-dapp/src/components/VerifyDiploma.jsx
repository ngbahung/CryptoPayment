import React, { useState } from 'react';
import { fetchFromIPFS, getIpfsUrl } from '../services/ipfsService';
import { parseDiplomaMetadata, formatAddress } from '../utils/contractHelpers';
import { getEtherscanUrl } from '../utils/constants';

const VerifyDiploma = ({ 
  verifyDiploma,
  isCorrectNetwork,
  account 
}) => {
  const [tokenId, setTokenId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  const [metadata, setMetadata] = useState(null);

  // Auto-verify function using useCallback to avoid dependency issues
  const handleAutoVerify = React.useCallback(async (id) => {
    if (!id || parseInt(id) <= 0) return;

    setLoading(true);
    setError('');
    setVerificationResult(null);
    setMetadata(null);

    try {
      const result = await verifyDiploma(parseInt(id));
      setVerificationResult(result);

      // Fetch metadata from IPFS
      if (result.metadataURI) {
        try {
          const metadataJson = await fetchFromIPFS(result.metadataURI);
          const parsed = parseDiplomaMetadata(metadataJson);
          setMetadata(parsed);
        } catch (metaErr) {
          console.error('Error fetching metadata:', metaErr);
        }
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message || 'Failed to verify diploma. Token ID may not exist.');
    } finally {
      setLoading(false);
    }
  }, [verifyDiploma]);

  // Parse URL parameters and auto-verify if tokenId is provided
  React.useEffect(() => {
    const parseUrlParams = () => {
      // Parse hash parameters (e.g., #verify?tokenId=123)
      const hash = window.location.hash;
      if (!hash.includes('?')) return;

      const queryString = hash.split('?')[1];
      const params = new URLSearchParams(queryString);
      const urlTokenId = params.get('tokenId');

      if (urlTokenId && isCorrectNetwork) {
        setTokenId(urlTokenId);
        // Auto-verify after a short delay to ensure component is mounted
        setTimeout(() => {
          handleAutoVerify(urlTokenId);
        }, 500);
      }
    };

    parseUrlParams();
  }, [isCorrectNetwork, handleAutoVerify]);

  const handleVerify = async (e) => {
    e.preventDefault();

    if (!tokenId || parseInt(tokenId) <= 0) {
      setError('Please enter a valid token ID');
      return;
    }

    setLoading(true);
    setError('');
    setVerificationResult(null);
    setMetadata(null);

    try {
      const result = await verifyDiploma(parseInt(tokenId));
      setVerificationResult(result);

      // Fetch metadata from IPFS
      if (result.metadataURI) {
        try {
          const metadataJson = await fetchFromIPFS(result.metadataURI);
          const parsed = parseDiplomaMetadata(metadataJson);
          setMetadata(parsed);
        } catch (metaErr) {
          console.error('Error fetching metadata:', metaErr);
          // Continue without metadata
        }
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message || 'Failed to verify diploma. Token ID may not exist.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Only show network warning if connected but on wrong network
  if (account && !isCorrectNetwork) {
    return (
      <div className="verify-diploma">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to verify diplomas</p>
        </div>
      </div>
    );
  }

  return (
    <div className="verify-diploma">
      <h2>Verify Diploma</h2>
      <p className="section-description">
        Enter a diploma token ID to verify its authenticity on the blockchain
      </p>

      <form onSubmit={handleVerify} className="verify-form">
        <div className="form-group">
          <label htmlFor="tokenId">Diploma Token ID</label>
          <input
            type="number"
            id="tokenId"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            placeholder="Enter token ID (e.g., 1)"
            min="1"
            disabled={loading}
            required
          />
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg"
          disabled={loading || !tokenId}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Verifying...
            </>
          ) : (
            'Verify Diploma'
          )}
        </button>
      </form>

      {error && (
        <div className="alert alert-error">
          <div>
            <h3>Verification Failed</h3>
            <p>{error}</p>
          </div>
        </div>
      )}

      {verificationResult && (
        <div className={`verification-result ${verificationResult.isValid ? 'valid' : 'invalid'}`}>
          <div className="result-header">
            <div className="status-text">
              <h3>
                {verificationResult.isValid ? 'Valid Diploma' : 'Invalid / Revoked Diploma'}
              </h3>
              <p>
                {verificationResult.isValid 
                  ? 'This diploma has been verified on the blockchain' 
                  : 'This diploma has been revoked or is invalid'}
              </p>
            </div>
          </div>

          <div className="result-details">
            <div className="detail-section">
              <h4>Blockchain Information</h4>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Token ID:</span>
                  <span className="detail-value">#{tokenId}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Owner:</span>
                  <a 
                    href={getEtherscanUrl(verificationResult.owner, 'address')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="detail-link"
                  >
                    {formatAddress(verificationResult.owner, 6)}
                  </a>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Issue Date:</span>
                  <span className="detail-value">
                    {formatDate(verificationResult.issueDate)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Status:</span>
                  <span className={`status-badge ${verificationResult.isValid ? 'valid' : 'invalid'}`}>
                    {verificationResult.isValid ? 'Valid' : 'Revoked'}
                  </span>
                </div>
              </div>
            </div>

            {metadata && (
              <div className="detail-section">
                <h4>Diploma Information</h4>
                
                {metadata.image && (
                  <div className="diploma-image-preview">
                    <a 
                      href={getIpfsUrl(metadata.image)} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      <img 
                        src={getIpfsUrl(metadata.image)} 
                        alt="Diploma"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    </a>
                  </div>
                )}

                <div className="detail-grid">
                  <div className="detail-item">
                    <span className="detail-label">Student Name:</span>
                    <span className="detail-value">{metadata.studentName}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Course:</span>
                    <span className="detail-value">{metadata.courseName}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Institution:</span>
                    <span className="detail-value">{metadata.institution}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Diploma ID:</span>
                    <span className="detail-value">{metadata.diplomaId}</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Issue Date:</span>
                    <span className="detail-value">{metadata.issueDate}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="detail-section">
              <h4>Blockchain Proof</h4>
              <p className="proof-description">
                This diploma is permanently recorded on the Ethereum Sepolia blockchain. 
                You can verify this information independently on Etherscan.
              </p>
              <a 
                href={getEtherscanUrl(verificationResult.owner, 'address')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                View on Etherscan
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifyDiploma;

