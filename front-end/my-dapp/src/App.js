import React, { useState, useEffect } from 'react';
import './App.css';
import useWallet from './hooks/useWallet';
import useContract from './hooks/useContract';
import useRoles from './hooks/useRoles';
import WalletConnect from './components/WalletConnect';
import ApproveToken from './components/ApproveToken';
import IssueDiploma from './components/IssueDiploma';
import BatchIssueDiploma from './components/BatchIssueDiploma';
import ManageIssuedDiplomas from './components/ManageIssuedDiplomas';
import ViewDiplomas from './components/ViewDiplomas';
import VerifyDiploma from './components/VerifyDiploma';
import AdminPanel from './components/AdminPanel';

function App() {
  // Check URL hash for deep linking (e.g., #verify?tokenId=123)
  const getInitialTab = () => {
    const hash = window.location.hash;
    if (hash.startsWith('#verify')) {
      return 'verify';
    }
    return 'approve';
  };

  const [activeTab, setActiveTab] = useState(getInitialTab());
  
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
    diplomaManagerContract,
    getEDUBalance,
    approveEDU,
    getAllowance,
    transferEDUTokens,
    issueDiploma,
    batchIssueDiploma,
    verifyDiploma,
    getDiplomasByOwner,
    getAllDiplomas,
    getIssuancePrice,
    checkDiplomaIdExists,
    setIssuancePrice,
    addIssuer,
    removeIssuer,
    revokeDiploma,
    getIssuersWithStats,
  } = useContract(web3, account);

  // Roles hook
  const {
    isAdmin,
    isIssuer,
    roles,
    rolesLoading,
  } = useRoles(diplomaManagerContract, account);

  // Build tabs based on user roles
  const tabs = [
    { id: 'approve', label: '💰 Approve Tokens', visible: true },
    { id: 'issue', label: '🎓 Issue Diploma', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'batch', label: '📚 Batch Issue', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'manage', label: '📋 Manage Issued', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'view', label: '📜 My Diplomas', visible: true },
    { id: 'verify', label: '🔍 Verify', visible: true },
    { id: 'admin', label: '⚙️ Admin', visible: isAdmin, requiresRole: 'ADMIN' },
  ].filter(tab => tab.visible);

  // Auto-switch tab if current tab becomes unavailable
  useEffect(() => {
    if (!rolesLoading && isConnected) {
      const currentTabExists = tabs.find(tab => tab.id === activeTab);
      if (!currentTabExists && tabs.length > 0) {
        setActiveTab(tabs[0].id);
      }
    }
  }, [rolesLoading, isConnected, activeTab, tabs]);

  // Handle deep linking from URL hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#verify') && activeTab !== 'verify') {
        setActiveTab('verify');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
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
              roles={roles}
              rolesLoading={rolesLoading}
            />
          </div>
        </div>
      </header>

      <main className="app-main">
        {!isConnected ? (
          <div className="welcome-section">
            {/* Show Verify tab even when not connected if URL has #verify */}
            {activeTab === 'verify' ? (
              <div className="app-content">
                <div className="content-wrapper">
                  <VerifyDiploma
                    verifyDiploma={verifyDiploma}
                    isCorrectNetwork={isCorrectNetwork}
                    account={account}
                  />
                </div>
              </div>
            ) : (
              <div className="welcome-card">
                <h2>Welcome to Diploma DApp</h2>
                <p>
                  A decentralized application for issuing, managing, and verifying educational diplomas as NFTs on the Ethereum blockchain.
                </p>
                <div className="features">
                  <div className="feature">
                    <h3>Secure</h3>
                    <p>Diplomas are stored immutably on the blockchain</p>
                  </div>
                  <div className="feature">
                    <h3>Verifiable</h3>
                    <p>Anyone can verify the authenticity of a diploma</p>
                  </div>
                  <div className="feature">
                    <h3>Decentralized</h3>
                    <p>No single point of failure or control</p>
                  </div>
                </div>
                <p className="connect-prompt">
                  Connect your MetaMask wallet to get started
                </p>
                <p className="or-divider">OR</p>
                <button 
                  className="btn btn-secondary"
                  onClick={() => setActiveTab('verify')}
                >
                  🔍 Verify a Diploma
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {rolesLoading ? (
              <div className="loading-roles">
                <span className="spinner"></span>
                <p>Loading your permissions...</p>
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
                        title={tab.requiresRole ? `Requires ${tab.requiresRole} role` : ''}
                      >
                        <span className="tab-label">{tab.label}</span>
                        {tab.requiresRole && <span className="role-indicator">{tab.requiresRole}</span>}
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
                        isIssuer={isIssuer}
                        issueDiploma={issueDiploma}
                        getIssuancePrice={getIssuancePrice}
                        getEDUBalance={getEDUBalance}
                        getAllowance={getAllowance}
                        checkDiplomaIdExists={checkDiplomaIdExists}
                        isCorrectNetwork={isCorrectNetwork}
                      />
                    )}

                    {activeTab === 'batch' && (
                      <BatchIssueDiploma
                        account={account}
                        isIssuer={isIssuer}
                        batchIssueDiploma={batchIssueDiploma}
                        getIssuancePrice={getIssuancePrice}
                        getEDUBalance={getEDUBalance}
                        getAllowance={getAllowance}
                        checkDiplomaIdExists={checkDiplomaIdExists}
                        isCorrectNetwork={isCorrectNetwork}
                      />
                    )}

                    {activeTab === 'manage' && (
                      <ManageIssuedDiplomas
                        account={account}
                        isIssuer={isIssuer}
                        revokeDiploma={revokeDiploma}
                        isCorrectNetwork={isCorrectNetwork}
                        diplomaManagerContract={diplomaManagerContract}
                        web3={web3}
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
                        transferEDUTokens={transferEDUTokens}
                        getEDUBalance={getEDUBalance}
                        isCorrectNetwork={isCorrectNetwork}
                        getIssuersWithStats={getIssuersWithStats}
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
