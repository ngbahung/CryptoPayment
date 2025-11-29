import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import { formatTokenAmount, createDiplomaMetadata, parseTokenAmount, compareWeiAmounts } from '../utils/contractHelpers';
import { uploadFileToIPFS, uploadMetadataToIPFS, checkBackendHealth } from '../services/ipfsService';
import { getEtherscanUrl, BACKEND_API_URL } from '../utils/constants';

const IssueDiploma = ({ 
  account,
  isIssuer,
  issueDiploma, 
  getIssuancePrice,
  getEDUBalance,
  getAllowance,
  checkDiplomaIdExists,
  isCorrectNetwork
}) => {
  const [formData, setFormData] = useState({
    recipientAddress: '',
    studentName: '',
    courseName: '',
    institution: '',
    diplomaId: '',
    issueDate: new Date().toISOString().split('T')[0],
    graduationYear: new Date().getFullYear(),
    majorCode: '',
    studentId: '',
  });
  const [diplomaFile, setDiplomaFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [txHash, setTxHash] = useState('');
  const [tokenId, setTokenId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [issuancePrice, setIssuancePrice] = useState('0');
  const [balance, setBalance] = useState('0');
  const [allowance, setAllowance] = useState('0');
  const [backendAvailable, setBackendAvailable] = useState(null); // null = unknown, true/false = checked

  // Check backend availability on mount and periodically
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const available = await checkBackendHealth();
        setBackendAvailable(available);
      } catch (err) {
        setBackendAvailable(false);
      }
    };

    checkBackend();
    // Check every 30 seconds
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch price (recipient balance and allowance will be checked when address is entered)
  useEffect(() => {
    const fetchData = async () => {
      if (!account || !isCorrectNetwork) return;

      try {
        const price = await getIssuancePrice();
        setIssuancePrice(formatTokenAmount(price));
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [account, getIssuancePrice, isCorrectNetwork]);

  // Fetch recipient balance and allowance when address is entered
  useEffect(() => {
    const fetchRecipientData = async () => {
      if (!formData.recipientAddress || !isCorrectNetwork || !getEDUBalance || !getAllowance) {
        setBalance('0');
        setAllowance('0');
        return;
      }

      const web3 = new Web3();
      if (!web3.utils.isAddress(formData.recipientAddress)) {
        setBalance('0');
        setAllowance('0');
        return;
      }

      try {
        const bal = await getEDUBalance(formData.recipientAddress);
        setBalance(formatTokenAmount(bal));

        const DiplomaManagerArtifact = require('../contracts/DiplomaManager.json');
        const allow = await getAllowance(formData.recipientAddress, DiplomaManagerArtifact.address);
        setAllowance(formatTokenAmount(allow));
      } catch (err) {
        console.error('Error fetching recipient data:', err);
        setBalance('0');
        setAllowance('0');
      }
    };

    // Debounce to avoid too many calls
    const timer = setTimeout(fetchRecipientData, 500);
    return () => clearTimeout(timer);
  }, [formData.recipientAddress, getEDUBalance, getAllowance, isCorrectNetwork]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      setDiplomaFile(file);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    const web3 = new Web3();
    if (!web3.utils.isAddress(formData.recipientAddress)) {
      setError('Invalid recipient address');
      return;
    }

    if (!formData.studentName || !formData.courseName || !formData.institution || !formData.diplomaId) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setTxHash('');
    setTokenId('');

    try {
      // Check if diploma ID already exists
      setCurrentStep('Checking diploma ID uniqueness...');
      const idExists = await checkDiplomaIdExists(formData.diplomaId);
      if (idExists) {
        throw new Error(`Diploma ID "${formData.diplomaId}" already exists. Please use a unique diploma ID.`);
      }

      // Re-check recipient balance and allowance directly from blockchain BEFORE transaction
      setCurrentStep('Verifying recipient balance and approval...');
      
      const DiplomaManagerArtifact = require('../contracts/DiplomaManager.json');
      const issuancePriceWei = await getIssuancePrice();
      
      // Get fresh balance and allowance from blockchain
      const recipientBalanceWei = await getEDUBalance(formData.recipientAddress);
      const recipientAllowanceWei = await getAllowance(formData.recipientAddress, DiplomaManagerArtifact.address);
      
      // Compare in wei (exact comparison using string comparison)
      if (compareWeiAmounts(recipientBalanceWei, issuancePriceWei) < 0) {
        const balanceFloat = parseFloat(formatTokenAmount(recipientBalanceWei));
        const priceFloat = parseFloat(formatTokenAmount(issuancePriceWei));
        throw new Error(`Recipient (student) has insufficient EDU balance. They need ${priceFloat} EDU but have ${balanceFloat.toFixed(2)} EDU. Please distribute tokens to the student first.`);
      }
      
      if (compareWeiAmounts(recipientAllowanceWei, issuancePriceWei) < 0) {
        const allowanceFloat = parseFloat(formatTokenAmount(recipientAllowanceWei));
        const priceFloat = parseFloat(formatTokenAmount(issuancePriceWei));
        throw new Error(`Recipient (student) has not approved enough tokens. They need to approve at least ${priceFloat} EDU tokens to the DiplomaManager contract before you can issue a diploma. Current allowance: ${allowanceFloat.toFixed(2)} EDU.`);
      }
      // Check backend health before proceeding (needed for metadata upload)
      setCurrentStep('Checking backend connection...');
      const backendAvailable = await checkBackendHealth();
      if (!backendAvailable) {
        const backendUrl = BACKEND_API_URL.replace('/api', '');
        throw new Error(`Cannot connect to backend server at ${backendUrl}. Please ensure:\n\n1. Backend server is running (cd backend && npm start)\n2. Check backend/.env file has PINATA_API_KEY and PINATA_SECRET_KEY\n3. Verify backend is accessible at ${backendUrl}\n\nIf you don't need to upload files, you can still issue diplomas without files (file upload is optional).`);
      }

      // Step 1: Upload diploma file to IPFS (if provided)
      let diplomaIpfsUri = '';
      if (diplomaFile) {
        setCurrentStep('Uploading diploma file to IPFS...');
        const fileCid = await uploadFileToIPFS(diplomaFile);
        diplomaIpfsUri = `ipfs://${fileCid}`;
        console.log('Diploma file uploaded:', diplomaIpfsUri);
      }

      // Step 2: Create metadata
      setCurrentStep('Creating diploma metadata...');
      const metadata = createDiplomaMetadata({
        ...formData,
        imageIpfsUri: diplomaIpfsUri,
      });
      console.log('Metadata created:', metadata);

      // Step 3: Upload metadata to IPFS
      setCurrentStep('Uploading metadata to IPFS...');
      const metadataCid = await uploadMetadataToIPFS(metadata);
      const metadataUri = `ipfs://${metadataCid}`;
      console.log('Metadata uploaded:', metadataUri);

      // Step 4: Issue diploma on blockchain
      setCurrentStep('Issuing diploma on blockchain...');
      const result = await issueDiploma(
        formData.recipientAddress, 
        metadataUri,
        parseInt(formData.graduationYear),
        parseInt(formData.majorCode),
        parseInt(formData.studentId)
      );
      
      setTxHash(result.receipt.hash);
      setTokenId(result.tokenId ? result.tokenId.toString() : 'N/A');
      setSuccess('Diploma issued successfully!');
      
      // Reset form
      setFormData({
        recipientAddress: '',
        studentName: '',
        courseName: '',
        institution: '',
        diplomaId: '',
        issueDate: new Date().toISOString().split('T')[0],
        graduationYear: new Date().getFullYear(),
        majorCode: '',
        studentId: '',
      });
      setDiplomaFile(null);
      
      // Reset file input
      const fileInput = document.getElementById('diplomaFile');
      if (fileInput) fileInput.value = '';

    } catch (err) {
      console.error('Error issuing diploma:', err);
      
      // Simple error message handling
      let errorMessage = 'Failed to issue diploma';
      
      if (err.message) {
        errorMessage = err.message;
        // Replace \n with actual line breaks for display
        if (errorMessage.includes('\\n')) {
          errorMessage = errorMessage.replace(/\\n/g, '\n');
        }
      } else if (err.toString().includes('fetch') || err.toString().includes('Failed to connect')) {
        const backendUrl = BACKEND_API_URL.replace('/api', '');
        errorMessage = `Cannot connect to backend server. Please ensure:\n\n1. Backend is running: cd backend && npm start\n2. Backend is accessible at: ${backendUrl}\n3. Check backend/.env has PINATA_API_KEY and PINATA_SECRET_KEY`;
      } else if (err.toString().includes('reverted') || err.toString().includes('revert')) {
        errorMessage = 'Transaction failed. Please verify:\n1. Recipient has sufficient EDU tokens\n2. Recipient has approved DiplomaManager contract\n3. All required fields are valid';
      } else {
        errorMessage = err.toString() || 'Unknown error occurred';
      }
      
      // Replace \n with actual line breaks for display
      if (errorMessage.includes('\\n')) {
        errorMessage = errorMessage.replace(/\\n/g, '\n');
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
      setCurrentStep('');
    }
  };

  if (!isCorrectNetwork) {
    return (
      <div className="issue-diploma">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to issue diplomas</p>
        </div>
      </div>
    );
  }

  if (!isIssuer) {
    return (
      <div className="issue-diploma">
        <div className="alert alert-error">
          <h3>Access Denied - ISSUER_ROLE Required</h3>
          <p>
            You do not have the ISSUER_ROLE required to issue diplomas. 
            This feature is restricted to authorized educational institutions and administrators.
          </p>
          <div className="role-info">
            <h4>To obtain ISSUER_ROLE:</h4>
            <ol>
              <li>Contact a system administrator</li>
              <li>Provide your wallet address: <code>{account}</code></li>
              <li>The administrator will grant you ISSUER_ROLE using the Admin panel</li>
            </ol>
          </div>
          <p className="role-note">
            <strong>Note:</strong> Only authorized educational institutions should be granted issuer privileges.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="issue-diploma">
      <div className="issuer-badge-container">
        <span className="issuer-badge">✓ Authorized Issuer</span>
      </div>
      <h2>Issue Diploma</h2>
      <p className="section-description">
        Issue a new diploma NFT with metadata stored on IPFS
      </p>

      {/* Backend status warning */}
      {backendAvailable === false && (
        <div className="alert alert-warning" style={{marginBottom: '20px'}}>
          <h4>⚠️ Backend Server Not Available</h4>
          <p>
            Cannot connect to backend server at <code>{BACKEND_API_URL.replace('/api', '')}</code>.
            You need the backend running to upload files and metadata to IPFS.
          </p>
          <div className="backend-instructions" style={{marginTop: '12px', paddingLeft: '20px'}}>
            <strong>To fix this:</strong>
            <ol style={{marginTop: '8px', marginBottom: '8px'}}>
              <li>Open a new terminal and navigate to <code>backend</code> folder</li>
              <li>Run <code>npm start</code> to start the backend server</li>
              <li>Ensure <code>backend/.env</code> has PINATA_API_KEY and PINATA_SECRET_KEY</li>
              <li>Wait for backend to start, then refresh this page</li>
            </ol>
            <p style={{marginTop: '8px', marginBottom: 0}}><strong>Note:</strong> You can still issue diplomas without uploading files (file upload is optional).</p>
          </div>
        </div>
      )}

      {backendAvailable === true && (
        <div className="alert alert-success" style={{padding: '8px 16px', marginBottom: '16px', fontSize: '14px'}}>
          <span>✅ Backend server connected</span>
        </div>
      )}

      <div className="price-info-card">
        <div className="info-row">
          <span className="label">Issuance Price:</span>
          <span className="value">{parseFloat(issuancePrice).toFixed(2)} EDU</span>
        </div>
        {formData.recipientAddress && (
          <>
            <div className="info-row">
              <span className="label">Recipient Balance:</span>
              <span className={`value ${parseFloat(balance) >= parseFloat(issuancePrice) ? 'sufficient' : 'insufficient'}`}>
                {parseFloat(balance).toFixed(2)} EDU
              </span>
            </div>
            <div className="info-row">
              <span className="label">Recipient Allowance:</span>
              <span className={`value ${parseFloat(allowance) >= parseFloat(issuancePrice) ? 'sufficient' : 'insufficient'}`}>
                {parseFloat(allowance).toFixed(2)} EDU
              </span>
            </div>
            {(parseFloat(balance) < parseFloat(issuancePrice) || parseFloat(allowance) < parseFloat(issuancePrice)) && (
              <div className="info-warning">
                <p><strong>⚠️ Important:</strong> The recipient (student) must:</p>
                <ul>
                  <li>Have sufficient EDU tokens ({parseFloat(issuancePrice).toFixed(2)} EDU required)</li>
                  <li>Approve the DiplomaManager contract to spend tokens</li>
                </ul>
                <p>The student can approve tokens using the "Approve Tokens" tab.</p>
              </div>
            )}
          </>
        )}
        {!formData.recipientAddress && (
          <div className="info-hint">
            <p>Enter a recipient address above to check their balance and allowance.</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="diploma-form">
        <div className="form-group">
          <label htmlFor="recipientAddress">Recipient Wallet Address *</label>
          <input
            type="text"
            id="recipientAddress"
            name="recipientAddress"
            value={formData.recipientAddress}
            onChange={handleInputChange}
            placeholder="0x..."
            required
            disabled={loading}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="studentName">Student Name *</label>
            <input
              type="text"
              id="studentName"
              name="studentName"
              value={formData.studentName}
              onChange={handleInputChange}
              placeholder="John Doe"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="diplomaId">Diploma ID *</label>
            <input
              type="text"
              id="diplomaId"
              name="diplomaId"
              value={formData.diplomaId}
              onChange={handleInputChange}
              placeholder="CERT-2025-001"
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="courseName">Course/Program Name *</label>
          <input
            type="text"
            id="courseName"
            name="courseName"
            value={formData.courseName}
            onChange={handleInputChange}
            placeholder="Bachelor of Computer Science"
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="institution">Institution Name *</label>
          <input
            type="text"
            id="institution"
            name="institution"
            value={formData.institution}
            onChange={handleInputChange}
            placeholder="University Name"
            required
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label htmlFor="issueDate">Issue Date *</label>
          <input
            type="date"
            id="issueDate"
            name="issueDate"
            value={formData.issueDate}
            onChange={handleInputChange}
            required
            disabled={loading}
          />
        </div>

        <div className="form-section-title">
          <h3>Token ID Configuration</h3>
          <p className="section-hint">Token ID Format: YYYYMMSSSS (e.g., 2025140059 = Year 2025, Major 14, Student 0059)</p>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="graduationYear">Graduation Year * (YYYY)</label>
            <input
              type="number"
              id="graduationYear"
              name="graduationYear"
              value={formData.graduationYear}
              onChange={handleInputChange}
              placeholder="2025"
              min="2000"
              max="9999"
              required
              disabled={loading}
            />
            <small className="form-hint">4-digit year (2000-9999)</small>
          </div>

          <div className="form-group">
            <label htmlFor="majorCode">Major/Department Code * (MM)</label>
            <input
              type="number"
              id="majorCode"
              name="majorCode"
              value={formData.majorCode}
              onChange={handleInputChange}
              placeholder="14"
              min="0"
              max="99"
              required
              disabled={loading}
            />
            <small className="form-hint">2-digit code (00-99, e.g., 14 for IT)</small>
          </div>

          <div className="form-group">
            <label htmlFor="studentId">Student ID * (SSSS)</label>
            <input
              type="number"
              id="studentId"
              name="studentId"
              value={formData.studentId}
              onChange={handleInputChange}
              placeholder="59"
              min="0"
              max="9999"
              required
              disabled={loading}
            />
            <small className="form-hint">4-digit ID (0000-9999)</small>
          </div>
        </div>

        {formData.graduationYear && formData.majorCode && formData.studentId && (
          <div className="token-id-preview">
            <strong>Generated Token ID:</strong> {parseInt(formData.graduationYear) * 1000000 + parseInt(formData.majorCode || 0) * 10000 + parseInt(formData.studentId || 0)}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="diplomaFile">Diploma File (PDF/Image - Optional)</label>
          <input
            type="file"
            id="diplomaFile"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            disabled={loading}
          />
          <small className="form-hint">
            Upload a PDF or image of the diploma (max 10MB)
          </small>
          {diplomaFile && (
            <div className="file-preview">
              {diplomaFile.name} ({(diplomaFile.size / 1024).toFixed(2)} KB)
            </div>
          )}
        </div>

        <button 
          type="submit" 
          className="btn btn-primary btn-lg"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              {currentStep || 'Processing...'}
            </>
          ) : (
            'Issue Diploma'
          )}
        </button>
      </form>

      {error && (
        <div className="alert alert-error">
          <p style={{whiteSpace: 'pre-line'}}>{error}</p>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <p>{success}</p>
          <div className="success-details">
            {tokenId && <p><strong>Token ID:</strong> {tokenId}</p>}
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
        </div>
      )}
    </div>
  );
};

export default IssueDiploma;

