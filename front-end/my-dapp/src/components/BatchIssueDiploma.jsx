import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import { formatTokenAmount, createDiplomaMetadata } from '../utils/contractHelpers';
import { uploadFileToIPFS, uploadMetadataToIPFS } from '../services/ipfsService';
import { parseCSV, downloadCSVTemplate, validateBatchData } from '../utils/csvParser';
import { getEtherscanUrl } from '../utils/constants';

const BatchIssueDiploma = ({ 
  account,
  isIssuer,
  batchIssueDiploma,
  getIssuancePrice,
  getEDUBalance,
  getAllowance,
  checkDiplomaIdExists,
  isCorrectNetwork
}) => {
  const [diplomaData, setDiplomaData] = useState([]);
  const [templateFile, setTemplateFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [txHash, setTxHash] = useState('');
  const [tokenIds, setTokenIds] = useState([]);
  const [issuedDiplomas, setIssuedDiplomas] = useState([]); // Store diploma details with token IDs
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [issuancePrice, setIssuancePrice] = useState('0');
  const [balance, setBalance] = useState('0');
  const [allowance, setAllowance] = useState('0');
  const [csvErrors, setCsvErrors] = useState([]);
  const [activeTab, setActiveTab] = useState('csv'); // 'csv' or 'manual'
  const [recipientsData, setRecipientsData] = useState(new Map()); // Map of address -> {balance, allowance}

  // Fetch price
  useEffect(() => {
    const fetchPrice = async () => {
      if (!account || !isCorrectNetwork) return;

      try {
        const price = await getIssuancePrice();
        setIssuancePrice(formatTokenAmount(price));
      } catch (err) {
        console.error('Error fetching price:', err);
      }
    };

    fetchPrice();
  }, [account, getIssuancePrice, isCorrectNetwork]);

  // Fetch balance and allowance for each unique recipient address
  useEffect(() => {
    const fetchRecipientsData = async () => {
      if (!isCorrectNetwork || !getEDUBalance || !getAllowance || diplomaData.length === 0) {
        setRecipientsData(new Map());
        return;
      }

      const web3 = new Web3();
      const DiplomaManagerArtifact = require('../contracts/DiplomaManager.json');

      // Get unique recipient addresses
      const uniqueAddresses = [...new Set(diplomaData.map(d => d.recipientAddress).filter(addr => {
        return addr && web3.utils.isAddress(addr);
      }))];

      if (uniqueAddresses.length === 0) {
        setRecipientsData(new Map());
        return;
      }

      try {
        const dataMap = new Map();
        
        for (const address of uniqueAddresses) {
          const bal = await getEDUBalance(address);
          const allow = await getAllowance(address, DiplomaManagerArtifact.address);
          
          dataMap.set(address.toLowerCase(), {
            balance: formatTokenAmount(bal),
            allowance: formatTokenAmount(allow)
          });
        }

        setRecipientsData(dataMap);
      } catch (err) {
        console.error('Error fetching recipients data:', err);
      }
    };

    // Debounce to avoid too many calls
    const timer = setTimeout(fetchRecipientsData, 500);
    return () => clearTimeout(timer);
  }, [diplomaData, getEDUBalance, getAllowance, isCorrectNetwork]);

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setLoading(true);
      setError('');
      setCsvErrors([]);

      const { data, errors } = await parseCSV(file);
      
      if (errors.length > 0) {
        setCsvErrors(errors);
        setError(`Found ${errors.length} error(s) in CSV file. Please fix them and try again.`);
        setDiplomaData([]);
      } else {
        setDiplomaData(data);
        setSuccess(`Successfully loaded ${data.length} diploma(s) from CSV`);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      console.error('Error parsing CSV:', err);
      setError('Failed to parse CSV file: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('Template file size must be less than 10MB');
        return;
      }
      setTemplateFile(file);
      setError('');
    }
  };

  const addManualEntry = () => {
    setDiplomaData([
      ...diplomaData,
      {
        recipientAddress: '',
        studentName: '',
        courseName: '',
        institution: '',
        diplomaId: '',
        issueDate: new Date().toISOString().split('T')[0],
        graduationYear: new Date().getFullYear(),
        majorCode: '',
        studentId: '',
      }
    ]);
  };

  const removeEntry = (index) => {
    setDiplomaData(diplomaData.filter((_, i) => i !== index));
  };

  const updateEntry = (index, field, value) => {
    const newData = [...diplomaData];
    newData[index][field] = value;
    setDiplomaData(newData);
  };

  const clearAll = () => {
    setDiplomaData([]);
    setCsvErrors([]);
    setError('');
    setSuccess('');
    setTemplateFile(null);
    setIssuedDiplomas([]);
    setTokenIds([]);
    setTxHash('');
    
    // Reset file inputs
    const csvInput = document.getElementById('csvFile');
    const templateInput = document.getElementById('templateFile');
    if (csvInput) csvInput.value = '';
    if (templateInput) templateInput.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate batch data
    const validation = validateBatchData(diplomaData);
    if (!validation.isValid) {
      setError('Validation failed: ' + validation.errors.join('; '));
      return;
    }

    const totalCount = diplomaData.length;
    const totalCost = parseFloat(issuancePrice) * totalCount;
    const balanceFloat = parseFloat(balance);
    const allowanceFloat = parseFloat(allowance);

    // Check balance and allowance
    if (balanceFloat < totalCost) {
      setError(`Insufficient EDU balance. You need ${totalCost.toFixed(2)} EDU but have ${balanceFloat.toFixed(2)} EDU`);
      return;
    }

    if (allowanceFloat < totalCost) {
      setError(`Insufficient allowance. Please approve at least ${totalCost.toFixed(2)} EDU tokens first.`);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setTxHash('');
    setTokenIds([]);
    setProgress({ current: 0, total: totalCount });

    try {
      // Step 1: Check for duplicate diploma IDs in batch
      setCurrentStep('Validating diploma IDs...');
      const diplomaIds = diplomaData.map(d => d.diplomaId);
      const duplicatesInBatch = diplomaIds.filter((id, index) => diplomaIds.indexOf(id) !== index);
      
      if (duplicatesInBatch.length > 0) {
        throw new Error(`Duplicate diploma IDs found in batch: ${[...new Set(duplicatesInBatch)].join(', ')}. Each diploma must have a unique ID.`);
      }

      // Step 2: Check if any diploma ID already exists in blockchain
      for (let i = 0; i < diplomaData.length; i++) {
        const idExists = await checkDiplomaIdExists(diplomaData[i].diplomaId);
        if (idExists) {
          throw new Error(`Diploma ID "${diplomaData[i].diplomaId}" (row ${i + 1}) already exists. Please use unique diploma IDs.`);
        }
      }

      // Step 3: Upload template file to IPFS (if provided)
      let templateIpfsUri = '';
      if (templateFile) {
        setCurrentStep('Uploading template file to IPFS...');
        const fileCid = await uploadFileToIPFS(templateFile);
        templateIpfsUri = `ipfs://${fileCid}`;
        console.log('Template file uploaded:', templateIpfsUri);
      }

      // Step 4: Create and upload metadata for each diploma
      setCurrentStep('Creating and uploading diploma metadata...');
      const metadataURIs = [];
      
      for (let i = 0; i < diplomaData.length; i++) {
        setProgress({ current: i + 1, total: totalCount });
        
        const metadata = createDiplomaMetadata({
          ...diplomaData[i],
          imageIpfsUri: templateIpfsUri, // Use shared template for all
        });
        
        const metadataCid = await uploadMetadataToIPFS(metadata);
        const metadataUri = `ipfs://${metadataCid}`;
        metadataURIs.push(metadataUri);
        
        console.log(`Metadata ${i + 1}/${totalCount} uploaded:`, metadataUri);
      }

      // Step 5: Batch issue diplomas on blockchain
      setCurrentStep('Issuing diplomas on blockchain...');
      const recipients = diplomaData.map(d => d.recipientAddress);
      const graduationYears = diplomaData.map(d => parseInt(d.graduationYear));
      const majorCodes = diplomaData.map(d => parseInt(d.majorCode));
      const studentIds = diplomaData.map(d => parseInt(d.studentId));
      
      const result = await batchIssueDiploma(recipients, metadataURIs, graduationYears, majorCodes, studentIds);
      
      setTxHash(result.receipt.hash);
      setTokenIds(result.tokenIds || []);
      
      // Map token IDs with diploma details
      const issuedDetails = diplomaData.map((diploma, index) => ({
        tokenId: result.tokenIds[index],
        diplomaId: diploma.diplomaId,
        studentName: diploma.studentName,
        courseName: diploma.courseName,
        recipient: diploma.recipientAddress
      }));
      setIssuedDiplomas(issuedDetails);
      
      const successMsg = `Successfully issued ${totalCount} diploma(s)!`;
      setSuccess(successMsg);
      
      // Clear form data but keep success message and issued diplomas info
      setDiplomaData([]);
      setCsvErrors([]);
      setTemplateFile(null);
      
      // Reset file inputs
      const csvInput = document.getElementById('csvFile');
      const templateInput = document.getElementById('templateFile');
      if (csvInput) csvInput.value = '';
      if (templateInput) templateInput.value = '';

    } catch (err) {
      console.error('Error in batch issuance:', err);
      setError(err.message || 'Failed to issue diplomas');
    } finally {
      setLoading(false);
      setCurrentStep('');
      setProgress({ current: 0, total: 0 });
    }
  };

  if (!isCorrectNetwork) {
    return (
      <div className="batch-issue-diploma">
        <div className="alert alert-warning">
          <p>Please switch to Sepolia network to issue diplomas</p>
        </div>
      </div>
    );
  }

  if (!isIssuer) {
    return (
      <div className="batch-issue-diploma">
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
        </div>
      </div>
    );
  }

  // Check if all recipients have sufficient balance and allowance
  const web3 = new Web3();
  
  const recipientsWithIssues = diplomaData.filter(diploma => {
    if (!diploma.recipientAddress || !web3.utils.isAddress(diploma.recipientAddress)) return false;
    
    const recipientData = recipientsData.get(diploma.recipientAddress.toLowerCase());
    if (!recipientData) return true; // No data yet, consider as issue
    
    const balance = parseFloat(recipientData.balance);
    const allowance = parseFloat(recipientData.allowance);
    const price = parseFloat(issuancePrice);
    
    return balance < price || allowance < price;
  });

  const hasSufficientBalance = recipientsWithIssues.length === 0 && diplomaData.length > 0;
  const hasSufficientAllowance = recipientsWithIssues.length === 0 && diplomaData.length > 0;

  return (
    <div className="batch-issue-diploma">
      <div className="issuer-badge-container">
        <span className="issuer-badge">✓ Authorized Issuer</span>
      </div>
      <h2>Batch Issue Diplomas</h2>
      <p className="section-description">
        Issue multiple diploma NFTs in a single efficient transaction
      </p>

      {/* Price Info */}
      <div className="price-info-card">
        <div className="info-row">
          <span className="label">Price per Diploma:</span>
          <span className="value">{parseFloat(issuancePrice).toFixed(2)} EDU</span>
        </div>
        <div className="info-row">
          <span className="label">Diplomas to Issue:</span>
          <span className="value">{diplomaData.length}</span>
        </div>
        {recipientsWithIssues.length > 0 && (
          <div className="info-row warning">
            <span className="label">⚠️ Recipients with Insufficient Funds:</span>
            <span className="value insufficient">{recipientsWithIssues.length}</span>
          </div>
        )}
        {diplomaData.length > 0 && recipientsWithIssues.length === 0 && (
          <div className="info-row success">
            <span className="label">✓ All Recipients Ready:</span>
            <span className="value sufficient">All have sufficient balance & allowance</span>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button
          className={`tab-button ${activeTab === 'csv' ? 'active' : ''}`}
          onClick={() => setActiveTab('csv')}
        >
          📄 CSV Upload
        </button>
        <button
          className={`tab-button ${activeTab === 'manual' ? 'active' : ''}`}
          onClick={() => setActiveTab('manual')}
        >
          ✏️ Manual Entry
        </button>
      </div>

      {/* CSV Upload Tab */}
      {activeTab === 'csv' && (
        <div className="tab-content">
          <div className="form-group">
            <label htmlFor="csvFile">Upload CSV File</label>
            <input
              type="file"
              id="csvFile"
              accept=".csv"
              onChange={handleCSVUpload}
              disabled={loading}
            />
            <small className="form-hint">
              Upload a CSV file with diploma data. 
              <button 
                type="button" 
                className="link-button"
                onClick={downloadCSVTemplate}
              >
                Download template
              </button>
            </small>
          </div>

          {csvErrors.length > 0 && (
            <div className="csv-errors">
              <h4>CSV Errors ({csvErrors.length}):</h4>
              <ul>
                {csvErrors.slice(0, 10).map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
                {csvErrors.length > 10 && (
                  <li>... and {csvErrors.length - 10} more errors</li>
                )}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Tab */}
      {activeTab === 'manual' && (
        <div className="tab-content">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={addManualEntry}
            disabled={loading}
          >
            + Add Entry
          </button>
        </div>
      )}

      {/* Template File Upload */}
      {diplomaData.length > 0 && (
        <div className="form-group">
          <label htmlFor="templateFile">Diploma Template File (Optional)</label>
          <input
            type="file"
            id="templateFile"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleTemplateFileChange}
            disabled={loading}
          />
          <small className="form-hint">
            Upload a single diploma template that will be shared by all diplomas (max 10MB)
          </small>
          {templateFile && (
            <div className="file-preview">
              {templateFile.name} ({(templateFile.size / 1024).toFixed(2)} KB)
            </div>
          )}
        </div>
      )}

      {/* Diploma Data Table */}
      {diplomaData.length > 0 && (
        <div className="diploma-table-container">
          <div className="table-header">
            <h3>Diplomas to Issue ({diplomaData.length})</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={clearAll}
              disabled={loading}
            >
              Clear All
            </button>
          </div>
          
          <div className="diploma-table">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Recipient Address</th>
                  <th>Balance</th>
                  <th>Allowance</th>
                  <th>Student Name</th>
                  <th>Course</th>
                  <th>Institution</th>
                  <th>Diploma ID</th>
                  <th>Issue Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {diplomaData.map((diploma, index) => {
                  const recipientData = diploma.recipientAddress && web3.utils.isAddress(diploma.recipientAddress)
                    ? recipientsData.get(diploma.recipientAddress.toLowerCase())
                    : null;
                  
                  const recipientBalance = recipientData ? parseFloat(recipientData.balance) : 0;
                  const recipientAllowance = recipientData ? parseFloat(recipientData.allowance) : 0;
                  const price = parseFloat(issuancePrice);
                  const hasBalance = recipientBalance >= price;
                  const hasAllowance = recipientAllowance >= price;

                  return (
                  <tr key={index} className={(!hasBalance || !hasAllowance) && recipientData ? 'warning-row' : ''}>
                    <td>{index + 1}</td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.recipientAddress}
                          onChange={(e) => updateEntry(index, 'recipientAddress', e.target.value)}
                          placeholder="0x..."
                          disabled={loading}
                        />
                      ) : (
                        <span className="address-cell">{diploma.recipientAddress}</span>
                      )}
                    </td>
                    <td>
                      {recipientData ? (
                        <span className={hasBalance ? 'sufficient' : 'insufficient'}>
                          {recipientBalance.toFixed(2)} EDU
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      {recipientData ? (
                        <span className={hasAllowance ? 'sufficient' : 'insufficient'}>
                          {recipientAllowance.toFixed(2)} EDU
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.studentName}
                          onChange={(e) => updateEntry(index, 'studentName', e.target.value)}
                          placeholder="Student Name"
                          disabled={loading}
                        />
                      ) : (
                        diploma.studentName
                      )}
                    </td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.courseName}
                          onChange={(e) => updateEntry(index, 'courseName', e.target.value)}
                          placeholder="Course Name"
                          disabled={loading}
                        />
                      ) : (
                        diploma.courseName
                      )}
                    </td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.institution}
                          onChange={(e) => updateEntry(index, 'institution', e.target.value)}
                          placeholder="Institution"
                          disabled={loading}
                        />
                      ) : (
                        diploma.institution
                      )}
                    </td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.diplomaId}
                          onChange={(e) => updateEntry(index, 'diplomaId', e.target.value)}
                          placeholder="Diploma ID"
                          disabled={loading}
                        />
                      ) : (
                        diploma.diplomaId
                      )}
                    </td>
                    <td>
                      {activeTab === 'manual' ? (
                        <input
                          type="date"
                          value={diploma.issueDate}
                          onChange={(e) => updateEntry(index, 'issueDate', e.target.value)}
                          disabled={loading}
                        />
                      ) : (
                        diploma.issueDate
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-icon btn-danger"
                        onClick={() => removeEntry(index)}
                        disabled={loading}
                        title="Remove"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submit Button */}
      {diplomaData.length > 0 && (
        <button 
          type="button" 
          className="btn btn-primary btn-lg"
          onClick={handleSubmit}
          disabled={loading || !hasSufficientBalance || !hasSufficientAllowance}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              {currentStep || 'Processing...'}
              {progress.total > 0 && ` (${progress.current}/${progress.total})`}
            </>
          ) : (
            `Issue ${diplomaData.length} Diploma${diplomaData.length > 1 ? 's' : ''}`
          )}
        </button>
      )}

      {/* Error Display */}
      {error && (
        <div className="alert alert-error">
          <p>{error}</p>
        </div>
      )}

      {/* Success Display */}
      {success && (
        <div className="alert alert-success">
          <p>{success}</p>
          {issuedDiplomas.length > 0 && (
            <div className="success-details">
              <h4>Issued Diplomas:</h4>
              <div className="issued-diplomas-table">
                <table>
                  <thead>
                    <tr>
                      <th>Token ID</th>
                      <th>Diploma ID</th>
                      <th>Student Name</th>
                      <th>Course</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issuedDiplomas.map((diploma, index) => (
                      <tr key={index}>
                        <td><strong>#{diploma.tokenId}</strong></td>
                        <td>{diploma.diplomaId}</td>
                        <td>{diploma.studentName}</td>
                        <td>{diploma.courseName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {txHash && (
            <a 
              href={getEtherscanUrl(txHash, 'tx')}
              target="_blank"
              rel="noopener noreferrer"
              className="tx-link"
            >
              View Transaction on Etherscan
            </a>
          )}
        </div>
      )}
    </div>
  );
};

export default BatchIssueDiploma;

