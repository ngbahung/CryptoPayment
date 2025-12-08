import { useState, useEffect, useCallback } from 'react';
import Web3 from 'web3';
import { SEPOLIA_NETWORK } from '../utils/constants';

const useWallet = () => {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [web3, setWeb3] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(false);
  const [error, setError] = useState(null);
  const [balance, setBalance] = useState('0');

  // Check if MetaMask is installed
  const isMetaMaskInstalled = useCallback(() => {
    return typeof window.ethereum !== 'undefined';
  }, []);

  // Update balance
  const updateBalance = useCallback(async (address, web3Instance) => {
    if (!address || !web3Instance) return;
    try {
      const balance = await web3Instance.eth.getBalance(address);
      setBalance(web3Instance.utils.fromWei(balance, 'ether'));
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  }, []);

  // Check network
  const checkNetwork = useCallback((chainId) => {
    const isCorrect = chainId === SEPOLIA_NETWORK.chainIdDecimal || 
                     chainId === parseInt(SEPOLIA_NETWORK.chainId, 16);
    setIsCorrectNetwork(isCorrect);
    return isCorrect;
  }, []);

  // Connect wallet
  const connectWallet = useCallback(async () => {
    if (!isMetaMaskInstalled()) {
      setError('MetaMask is not installed. Please install MetaMask to continue.');
      return false;
    }

    try {
      setError(null);
      
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      // Create Web3 instance
      const web3Instance = new Web3(window.ethereum);
      const networkId = await web3Instance.eth.getChainId();

      setAccount(accounts[0]);
      setWeb3(web3Instance);
      setChainId(Number(networkId));
      setIsConnected(true);
      
      // Check if on correct network
      checkNetwork(Number(networkId));
      
      // Update balance
      updateBalance(accounts[0], web3Instance);

      return true;
    } catch (error) {
      console.error('Error connecting wallet:', error);
      setError(error.message || 'Failed to connect wallet');
      return false;
    }
  }, [isMetaMaskInstalled, checkNetwork, updateBalance]);

  // Disconnect wallet
  const disconnect = useCallback(() => {
    setAccount(null);
    setWeb3(null);
    setChainId(null);
    setIsConnected(false);
    setIsCorrectNetwork(false);
    setBalance('0');
    setError(null);
  }, []);

  // Switch to Sepolia network
  const switchToSepolia = useCallback(async () => {
    if (!isMetaMaskInstalled()) {
      setError('MetaMask is not installed');
      return false;
    }

    try {
      setError(null);
      
      // Try to switch to Sepolia
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_NETWORK.chainId }],
      });

      return true;
    } catch (switchError) {
      // This error code indicates that the chain has not been added to MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [SEPOLIA_NETWORK],
          });
          return true;
        } catch (addError) {
          console.error('Error adding network:', addError);
          setError('Failed to add Sepolia network');
          return false;
        }
      } else {
        console.error('Error switching network:', switchError);
        setError('Failed to switch to Sepolia network');
        return false;
      }
    }
  }, [isMetaMaskInstalled]);

  // Listen to account changes
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (accounts[0] !== account) {
        setAccount(accounts[0]);
        if (web3) {
          updateBalance(accounts[0], web3);
        }
      }
    };

    const handleChainChanged = (chainIdHex) => {
      const newChainId = parseInt(chainIdHex, 16);
      setChainId(newChainId);
      checkNetwork(newChainId);
      
      // Reload Web3 instance
      if (window.ethereum) {
        const newWeb3 = new Web3(window.ethereum);
        setWeb3(newWeb3);
        
        if (account) {
          updateBalance(account, newWeb3);
        }
      }
    };

    const handleDisconnect = () => {
      disconnect();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    window.ethereum.on('disconnect', handleDisconnect);

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
        window.ethereum.removeListener('disconnect', handleDisconnect);
      }
    };
  }, [account, web3, isMetaMaskInstalled, disconnect, checkNetwork, updateBalance]);

  // Auto-connect if previously connected
  useEffect(() => {
    const autoConnect = async () => {
      if (!isMetaMaskInstalled()) return;

      try {
        const accounts = await window.ethereum.request({
          method: 'eth_accounts',
        });

        if (accounts.length > 0) {
          await connectWallet();
        }
      } catch (error) {
        console.error('Error auto-connecting:', error);
      }
    };

    autoConnect();
  }, [isMetaMaskInstalled, connectWallet]); // Only run once on mount

  return {
    account,
    chainId,
    web3,
    isConnected,
    isCorrectNetwork,
    error,
    balance,
    connectWallet,
    disconnect,
    switchToSepolia,
    isMetaMaskInstalled: isMetaMaskInstalled(),
  };
};

export default useWallet;

