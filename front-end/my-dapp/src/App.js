import React, { useState, useEffect, useRef } from 'react';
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

// Tab titles mapping
const tabTitles = {
  'approve': 'Approve Tokens - Diploma DApp',
  'issue': 'Issue Diploma - Diploma DApp',
  'batch': 'Batch Issue - Diploma DApp',
  'manage': 'Manage Issued - Diploma DApp',
  'view': 'My Diplomas - Diploma DApp',
  'verify': 'Verify Diploma - Diploma DApp',
  'admin-distribute': 'Distribute Tokens - Admin - Diploma DApp',
  'admin-pricing': 'Pricing - Admin - Diploma DApp',
  'admin-issuers': 'Manage Issuers - Admin - Diploma DApp',
  'admin-revoke': 'Revoke Diplomas - Admin - Diploma DApp',
  'admin-diplomas': 'Manage Diplomas - Admin - Diploma DApp',
};

function App() {

  // Check URL hash for deep linking (e.g., #verify?tokenId=123, #admin, #issue)
  const getInitialTab = () => {
    const hash = window.location.hash;
    console.log('[App] Initial hash on load:', hash);
    
    // Remove # and any query parameters
    const hashPath = hash.split('?')[0].replace('#', '').toLowerCase();
    
    // Valid tab IDs
    const validTabs = ['approve', 'issue', 'batch', 'manage', 'view', 'verify', 'admin-distribute', 'admin-pricing', 'admin-issuers', 'admin-revoke', 'admin-diplomas'];
    
    // Handle legacy 'admin' hash - redirect to first admin tab
    if (hashPath === 'admin') {
      console.log('[App] Found legacy admin hash, redirecting to admin-distribute');
      return 'admin-distribute';
    }
    
    // If hash matches a valid tab, use it
    if (hashPath && validTabs.includes(hashPath)) {
      console.log('[App] Found valid hash, setting initial tab to:', hashPath);
      return hashPath;
    }
    
    // Special case for verify with query params
    if (hash.toLowerCase().startsWith('#verify')) {
      console.log('[App] Found verify hash with params, setting initial tab to: verify');
      return 'verify';
    }
    
    // Default to approve if no valid hash
    console.log('[App] No valid hash found, defaulting to: approve');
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
  // Hide "Approve Tokens" and "My Diplomas" for users with special roles (admin/issuer)
  // These features are only needed for regular users (students) who don't have special roles
  // - "Approve Tokens": Students need to approve tokens to pay for diplomas
  // - "My Diplomas": Students need to view their own diplomas
  const hasSpecialRole = isAdmin || isIssuer;
  const tabs = [
    { id: 'approve', label: '💰 Approve Tokens', visible: !hasSpecialRole },
    { id: 'issue', label: '🎓 Issue Diploma', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'batch', label: '📚 Batch Issue', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'manage', label: '📋 Manage Issued', visible: isIssuer, requiresRole: 'ISSUER' },
    { id: 'view', label: '📜 My Diplomas', visible: !hasSpecialRole },
    { id: 'verify', label: '🔍 Verify', visible: true },
    // Admin tabs - moved from AdminPanel internal navigation
    { id: 'admin-distribute', label: '💰 Distribute Tokens', visible: isAdmin, requiresRole: 'ADMIN' },
    { id: 'admin-pricing', label: '💵 Pricing', visible: isAdmin, requiresRole: 'ADMIN' },
    { id: 'admin-issuers', label: '👥 Manage Issuers', visible: isAdmin, requiresRole: 'ADMIN' },
    { id: 'admin-revoke', label: '🚫 Revoke Diplomas', visible: isAdmin, requiresRole: 'ADMIN' },
    { id: 'admin-diplomas', label: '📜 Manage Diplomas', visible: isAdmin, requiresRole: 'ADMIN' },
  ].filter(tab => tab.visible);

  // Update document title based on active tab
  useEffect(() => {
    const title = tabTitles[activeTab] || 'Diploma DApp';
    document.title = title;
  }, [activeTab]);

  // Update URL hash when tab changes (but preserve query params for verify)
  // Use a ref to track if this is the initial mount to avoid overwriting the hash on first load
  const isInitialMount = useRef(true);
  
  useEffect(() => {
    // On initial mount, don't update the hash - let getInitialTab() handle it
    if (isInitialMount.current) {
      isInitialMount.current = false;
      // Only update hash if there's no hash at all (fresh page load)
      if (!window.location.hash || window.location.hash === '#') {
        window.location.hash = `#${activeTab}`;
      }
      return;
    }
    
    // After initial mount, update hash when tab changes
    const currentHash = window.location.hash;
    const hashPath = currentHash.split('?')[0].replace('#', '');
    const queryParams = currentHash.includes('?') ? currentHash.split('?')[1] : '';
    
    // Only update hash if it's different from current tab
    // This prevents unnecessary updates and potential loops
    if (hashPath !== activeTab) {
      if (activeTab === 'verify' && queryParams) {
        // Preserve query params for verify tab
        window.location.hash = `#verify?${queryParams}`;
      } else {
        // Update hash to match active tab
        window.location.hash = `#${activeTab}`;
      }
    }
  }, [activeTab]);

  // Auto-switch tab if current tab becomes unavailable (but only after roles have loaded)
  // This effect should NOT run on initial mount if there's a valid hash
  const hasCheckedInitialHash = useRef(false);
  
  useEffect(() => {
    // On initial mount, if there's a hash, don't auto-switch
    if (!hasCheckedInitialHash.current) {
      const hash = window.location.hash;
      if (hash && hash !== '#') {
        hasCheckedInitialHash.current = true;
        console.log('[App] Initial hash detected, skipping auto-switch check');
        return;
      }
      hasCheckedInitialHash.current = true;
    }
    
    // Only run this check after roles have finished loading and user is connected
    // This prevents switching away from a valid tab during initial load
    if (!rolesLoading && isConnected) {
      const currentTabExists = tabs.find(tab => tab.id === activeTab);
      if (!currentTabExists && tabs.length > 0) {
        // Only switch if the current tab is truly not available
        // Check if it's a role-restricted tab that the user doesn't have access to
        const restrictedTabs = ['issue', 'batch', 'manage', 'admin-distribute', 'admin-pricing', 'admin-issuers', 'admin-revoke', 'admin-diplomas'];
        if (restrictedTabs.includes(activeTab)) {
          // User tried to access a restricted tab but doesn't have the role
          console.log(`[App] Tab ${activeTab} not available (no role), switching to ${tabs[0].id}`);
          setActiveTab(tabs[0].id);
        }
        // If it's a public tab (approve, view, verify) and not in tabs, something is wrong
        // but we'll still switch to be safe
        else if (!restrictedTabs.includes(activeTab)) {
          console.log(`[App] Tab ${activeTab} not found in available tabs, switching to ${tabs[0].id}`);
          setActiveTab(tabs[0].id);
        }
      } else if (currentTabExists) {
        console.log(`[App] Tab ${activeTab} is available, keeping it`);
      }
    }
  }, [rolesLoading, isConnected, activeTab, tabs]);

  // Handle deep linking from URL hash changes (browser back/forward, direct URL)
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      const hashPath = hash.split('?')[0].replace('#', '');
      const validTabs = ['approve', 'issue', 'batch', 'manage', 'view', 'verify', 'admin-distribute', 'admin-pricing', 'admin-issuers', 'admin-revoke', 'admin-diplomas'];
      
      // If hash matches a valid tab and it's different from current, switch to it
      if (hashPath && validTabs.includes(hashPath) && hashPath !== activeTab) {
        setActiveTab(hashPath);
      } else if (hash.startsWith('#verify') && activeTab !== 'verify') {
        // Special case for verify with query params
        setActiveTab('verify');
      }
    };

    // Check hash on mount in case user navigated directly to a URL
    handleHashChange();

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
                  onClick={() => {
                    setActiveTab('verify');
                    window.location.hash = '#verify';
                  }}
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
                        onClick={() => {
                          setActiveTab(tab.id);
                          // Update hash immediately for better UX
                          window.location.hash = `#${tab.id}`;
                        }}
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

                    {/* Admin tabs - moved from AdminPanel internal navigation */}
                    {(activeTab === 'admin-distribute' || 
                      activeTab === 'admin-pricing' || 
                      activeTab === 'admin-issuers' || 
                      activeTab === 'admin-revoke' || 
                      activeTab === 'admin-diplomas') && (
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
                        activeSection={activeTab.replace('admin-', '')}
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
