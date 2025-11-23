import React, { useState } from 'react';
import './App.css';
import useWallet from './hooks/useWallet';
import useContract from './hooks/useContract';
import WalletConnect from './components/WalletConnect';
import ApproveToken from './components/ApproveToken';
import IssueDiploma from './components/IssueDiploma';
import ViewDiplomas from './components/ViewDiplomas';
import VerifyDiploma from './components/VerifyDiploma';

function App() {
  const [activeTab, setActiveTab] = useState('approve');
  
  // Wallet hook
  const {
    account,
    balance,
    isConnected,
    isCorrectNetwork,
    chainId,
    error: walletError,
    connectWallet,
    disconnect,
    switchToSepolia,
    isMetaMaskInstalled,
    web3,
  } = useWallet();

  // Contract hook
  const {
    getEDUBalance,
    approveEDU,
    getAllowance,
    transferEDU,
    issueDiploma,
    verifyDiploma,
    getDiplomasByOwner,
    getIssuancePrice,
  } = useContract(web3, account);

  const tabs = [
    { id: 'approve', label: '💰 Approve Tokens', icon: '💰' },
    { id: 'issue', label: '🎓 Issue Diploma', icon: '🎓' },
    { id: 'view', label: '📜 My Diplomas', icon: '📜' },
    { id: 'verify', label: '🔍 Verify', icon: '🔍' },
  ];

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo">🎓</div>
            <div className="app-title">
              <h1>Diploma DApp</h1>
              <p className="tagline">Blockchain-based Diploma Management System</p>
            </div>
          </div>
          <div className="header-right">
            <WalletConnect
              account={account}
              balance={balance}
              isConnected={isConnected}
              isCorrectNetwork={isCorrectNetwork}
              chainId={chainId}
              error={walletError}
              onConnect={connectWallet}
              onDisconnect={disconnect}
              onSwitchNetwork={switchToSepolia}
              isMetaMaskInstalled={isMetaMaskInstalled}
            />
          </div>
        </div>
      </header>

      <main className="app-main">
        {!isConnected ? (
          <div className="welcome-section">
            <div className="welcome-card">
              <h2>Welcome to Diploma DApp</h2>
              <p>
                A decentralized application for issuing, managing, and verifying educational diplomas as NFTs on the Ethereum blockchain.
              </p>
              <div className="features">
                <div className="feature">
                  <div className="feature-icon">🔐</div>
                  <h3>Secure</h3>
                  <p>Diplomas are stored immutably on the blockchain</p>
                </div>
                <div className="feature">
                  <div className="feature-icon">✅</div>
                  <h3>Verifiable</h3>
                  <p>Anyone can verify the authenticity of a diploma</p>
                </div>
                <div className="feature">
                  <div className="feature-icon">🌐</div>
                  <h3>Decentralized</h3>
                  <p>No single point of failure or control</p>
                </div>
              </div>
              <p className="connect-prompt">
                Connect your MetaMask wallet to get started
              </p>
            </div>
          </div>
        ) : (
          <>
            <nav className="app-nav">
              <div className="nav-tabs">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <span className="tab-icon">{tab.icon}</span>
                    <span className="tab-label">{tab.label}</span>
                  </button>
                ))}
              </div>
            </nav>

            <div className="app-content">
              <div className="content-wrapper">
                {activeTab === 'approve' && (
                  <ApproveToken
                    account={account}
                    getEDUBalance={getEDUBalance}
                    approveEDU={approveEDU}
                    getAllowance={getAllowance}
                    isCorrectNetwork={isCorrectNetwork}
                  />
                )}

                {activeTab === 'issue' && (
                  <IssueDiploma
                    account={account}
                    issueDiploma={issueDiploma}
                    getIssuancePrice={getIssuancePrice}
                    getEDUBalance={getEDUBalance}
                    getAllowance={getAllowance}
                    isCorrectNetwork={isCorrectNetwork}
                  />
                )}

                {activeTab === 'view' && (
                  <ViewDiplomas
                    account={account}
                    getDiplomasByOwner={getDiplomasByOwner}
                    isCorrectNetwork={isCorrectNetwork}
                  />
                )}

                {activeTab === 'verify' && (
                  <VerifyDiploma
                    verifyDiploma={verifyDiploma}
                    isCorrectNetwork={isCorrectNetwork}
                  />
                )}
              </div>
            </div>
                    {activeTab === 'verify' && (
                      <VerifyDiploma
                        verifyDiploma={verifyDiploma}
                        isCorrectNetwork={isCorrectNetwork}
                      />
                    )}

                    {activeTab === 'admin' && (
                      <AdminPanel
                        account={account}
                        isAdmin={isAdmin}
                        setIssuancePrice={setIssuancePrice}
                        getIssuancePrice={getIssuancePrice}
                        addIssuer={addIssuer}
                        removeIssuer={removeIssuer}
                        revokeDiploma={revokeDiploma}
                        getAllDiplomas={getAllDiplomas}
                        transferEDU={transferEDU}
                        getEDUBalance={getEDUBalance}
                        isCorrectNetwork={isCorrectNetwork}
                      />
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-content">
          <p>&copy; 2025 Diploma DApp. Built on Ethereum Sepolia Testnet.</p>
          <div className="footer-links">
            <a href="https://sepolia.etherscan.io/" target="_blank" rel="noopener noreferrer">
              Sepolia Explorer
            </a>
            <span>•</span>
            <a href="https://metamask.io/" target="_blank" rel="noopener noreferrer">
              MetaMask
            </a>
            <span>•</span>
            <a href="https://docs.openzeppelin.com/" target="_blank" rel="noopener noreferrer">
              OpenZeppelin
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
