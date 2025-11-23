import React from 'react';
import { formatAddress } from '../utils/contractHelpers';
import { getEtherscanUrl } from '../utils/constants';
import { formatRoleDisplay } from '../utils/roleHelpers';

const WalletConnect = ({ 
  account, 
  balance, 
  isConnected, 
  isCorrectNetwork, 
  chainId,
  error,
  onConnect, 
  onDisconnect,
  onSwitchNetwork,
  isMetaMaskInstalled,
  roles,
  rolesLoading
}) => {
  if (!isMetaMaskInstalled) {
    return (
      <div className="wallet-connect">
        <div className="alert alert-warning">
          <h3>MetaMask Not Found</h3>
          <p>Please install MetaMask to use this DApp.</p>
          <a 
            href="https://metamask.io/download/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Install MetaMask
          </a>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="wallet-connect">
        <div className="wallet-info">
          <h3>Connect Your Wallet</h3>
          <p>Connect your MetaMask wallet to start using the Diploma DApp</p>
          <button onClick={onConnect} className="btn btn-primary btn-lg">
            Connect MetaMask
          </button>
        </div>
        {error && (
          <div className="alert alert-error">
            <p>{error}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="wallet-connect connected">
      <div className="wallet-info-card">
        <div className="wallet-status">
          <span className="status-indicator connected"></span>
          <span className="status-text">Connected</span>
        </div>

        <div className="wallet-details">
          <div className="detail-row">
            <span className="label">Address:</span>
            <a 
              href={getEtherscanUrl(account, 'address')}
              target="_blank"
              rel="noopener noreferrer"
              className="address-link"
            >
              {formatAddress(account, 6)}
            </a>
          </div>

          <div className="detail-row">
            <span className="label">Balance:</span>
            <span className="value">{parseFloat(balance).toFixed(4)} ETH</span>
          </div>

          <div className="detail-row">
            <span className="label">Network:</span>
            {isCorrectNetwork ? (
              <span className="network-badge correct">
                Sepolia Testnet
              </span>
            ) : (
              <div className="network-warning">
                <span className="network-badge incorrect">
                  Wrong Network (Chain ID: {chainId})
                </span>
                <button 
                  onClick={onSwitchNetwork}
                  className="btn btn-warning btn-sm"
                >
                  Switch to Sepolia
                </button>
              </div>
            )}
          </div>

          {/* Role Badges */}
          {isCorrectNetwork && (
            <div className="detail-row">
              <span className="label">Roles:</span>
              <div className="roles-container">
                {rolesLoading ? (
                  <span className="role-loading">Loading...</span>
                ) : roles && roles.length > 0 ? (
                  roles.map((role) => {
                    const roleDisplay = formatRoleDisplay(role);
                    return (
                      <span 
                        key={role}
                        className="role-badge"
                        style={{ backgroundColor: roleDisplay.color }}
                        title={roleDisplay.description}
                      >
                        {roleDisplay.label}
                      </span>
                    );
                  })
                ) : (
                  <span className="no-role">No special roles</span>
                )}
              </div>
            </div>
          )}
        </div>

        <button 
          onClick={onDisconnect} 
          className="btn btn-secondary btn-sm"
        >
          Disconnect
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};

export default WalletConnect;

