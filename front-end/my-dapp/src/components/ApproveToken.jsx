import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { formatTokenAmount, parseTokenAmount } from '../utils/contractHelpers';
import { getEtherscanUrl } from '../utils/constants';
import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';

const ApproveToken = ({ 
  account,
  getEDUBalance, 
  approveEDU, 
  getAllowance,
  isCorrectNetwork
}) => {
  const [balance, setBalance] = useState('0');
  const [allowance, setAllowance] = useState('0');
  const [approvalAmount, setApprovalAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch balance and allowance
  useEffect(() => {
    const fetchData = async () => {
      if (!account || !isCorrectNetwork) return;

      try {
        const bal = await getEDUBalance(account);
        setBalance(formatTokenAmount(bal));

        const allow = await getAllowance(account, DiplomaManagerArtifact.address);
        setAllowance(formatTokenAmount(allow));
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [account, getEDUBalance, getAllowance, isCorrectNetwork]);

  const handleApprove = async (e) => {
    e.preventDefault();
    
    if (!approvalAmount || parseFloat(approvalAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setTxHash('');

    try {
      const amount = parseTokenAmount(approvalAmount);
      const receipt = await approveEDU(DiplomaManagerArtifact.address, amount);
      
      setTxHash(receipt.hash);
      setSuccess(`Successfully approved ${approvalAmount} EDU tokens!`);
      setApprovalAmount('');
      
      // Refresh allowance
      const newAllowance = await getAllowance(account, DiplomaManagerArtifact.address);
      setAllowance(formatTokenAmount(newAllowance));
    } catch (err) {
      console.error('Approval error:', err);
      setError(err.message || 'Failed to approve tokens');
    } finally {
      setLoading(false);
    }
  };

  const setMaxAmount = () => {
    setApprovalAmount(balance);
  };

  if (!isCorrectNetwork) {
    return (
      <div className="approve-token">
        <div className="alert alert-warning">
          <p>⚠️ Please switch to Sepolia network to approve tokens</p>
        </div>
      </div>
    );
  }

  return (
    <div className="approve-token">
      <h2>💰 Approve EDU Tokens</h2>
      <p className="section-description">
        Approve EDU tokens for the DiplomaManager contract to issue diplomas
      </p>

      <div className="token-info-cards">
        <div className="info-card">
          <div className="card-label">Your EDU Balance</div>
          <div className="card-value">{parseFloat(balance).toFixed(2)} EDU</div>
        </div>
        <div className="info-card">
          <div className="card-label">Current Allowance</div>
          <div className="card-value">{parseFloat(allowance).toFixed(2)} EDU</div>
        </div>
      </div>

      <form onSubmit={handleApprove} className="approval-form">
        <div className="form-group">
          <label htmlFor="approvalAmount">Approval Amount (EDU)</label>
          <div className="input-with-button">
            <input
              type="number"
              id="approvalAmount"
              value={approvalAmount}
              onChange={(e) => setApprovalAmount(e.target.value)}
              placeholder="Enter amount to approve"
              step="0.01"
              min="0"
              disabled={loading}
            />
            <button 
              type="button"
              onClick={setMaxAmount}
              className="btn btn-secondary btn-sm"
              disabled={loading}
            >
              MAX
            </button>
          </div>
          <small className="form-hint">
            Recommended: Approve at least 100 EDU per diploma you plan to issue
          </small>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg"
          disabled={loading || !approvalAmount}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Approving...
            </>
          ) : (
            'Approve EDU Tokens'
          )}
        </button>
      </form>

      {error && (
        <div className="alert alert-error">
          <p>❌ {error}</p>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <p>✅ {success}</p>
          {txHash && (
            <a 
              href={getEtherscanUrl(txHash, 'tx')}
              target="_blank"
              rel="noopener noreferrer"
              className="tx-link"
            >
              View Transaction →
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default ApproveToken;

