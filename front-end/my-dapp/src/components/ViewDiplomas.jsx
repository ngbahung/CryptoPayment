import React, { useState, useEffect } from 'react';
import { fetchFromIPFS, getIpfsUrl } from '../services/ipfsService';
import { parseDiplomaMetadata } from '../utils/contractHelpers';
import { getEtherscanTokenUrl } from '../utils/constants';
import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';
import DiplomaQRCode from './DiplomaQRCode';

const ViewDiplomas = ({ 
  account, 
  getDiplomasByOwner,
  isCorrectNetwork
}) => {
  const [diplomas, setDiplomas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDiplomas = async () => {
      if (!account || !isCorrectNetwork) return;

      setLoading(true);
      setError('');

      try {
        const diplomaList = await getDiplomasByOwner(account);
        
        // Fetch metadata for each diploma
        const diplomasWithMetadata = await Promise.all(
          diplomaList.map(async (diploma) => {
            try {
              const metadata = await fetchFromIPFS(diploma.tokenURI);
              const parsed = parseDiplomaMetadata(metadata);
              
              return {
                ...diploma,
                metadata: parsed,
              };
            } catch (err) {
              console.error(`Error fetching metadata for token ${diploma.tokenId}:`, err);
              return {
                ...diploma,
                metadata: null,
              };
            }
          })
        );

        setDiplomas(diplomasWithMetadata);
      } catch (err) {
        console.error('Error fetching diplomas:', err);
        setError(err.message || 'Failed to fetch diplomas');
      } finally {
        setLoading(false);
      }
    };

    fetchDiplomas();
  }, [account, getDiplomasByOwner, isCorrectNetwork]);

  if (!isCorrectNetwork) {
    return (
      <div className="view-diplomas">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to view your diplomas</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="view-diplomas">
        <h2>My Diplomas</h2>
        <div className="loading-container">
          <span className="spinner"></span>
          <p>Loading diplomas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="view-diplomas">
        <h2>My Diplomas</h2>
        <div className="alert alert-error">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (diplomas.length === 0) {
    return (
      <div className="view-diplomas">
        <h2>My Diplomas</h2>
        <div className="empty-state">
          <h3>No Diplomas Found</h3>
          <p>You don't have any diplomas yet. Issue your first diploma to get started!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="view-diplomas">
      <h2>My Diplomas</h2>
      <p className="section-description">
        View all diploma NFTs you own ({diplomas.length} total)
      </p>

      <div className="diplomas-grid">
        {diplomas.map((diploma) => (
          <div key={diploma.tokenId} className={`diploma-card ${!diploma.isValid ? 'revoked' : ''}`}>
            {!diploma.isValid && (
              <div className="revoked-badge">REVOKED</div>
            )}
            
            <div className="diploma-header">
              <h3>Diploma #{diploma.tokenId}</h3>
              {diploma.isValid && <span className="valid-badge">Valid</span>}
            </div>

            {diploma.metadata ? (
              <div className="diploma-content">
                {diploma.metadata.image && (
                  <div className="diploma-image">
                    <a 
                      href={getIpfsUrl(diploma.metadata.image)} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      <img 
                        src={getIpfsUrl(diploma.metadata.image)} 
                        alt="Diploma"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="image-placeholder" style={{display: 'none'}}>
                        Diploma File
                      </div>
                    </a>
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
                </div>
              </div>
            ) : (
              <div className="diploma-content">
                <p className="no-metadata">Metadata not available</p>
              </div>
            )}

            <div className="diploma-qr-section">
              <DiplomaQRCode 
                tokenId={diploma.tokenId} 
                size={180}
                showDownload={true}
              />
            </div>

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
    </div>
  );
};

export default ViewDiplomas;

