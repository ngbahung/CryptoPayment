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
  const [issuedDiplomas, setIssuedDiplomas] = useState([]); // Store diploma details with token IDs
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [issuancePrice, setIssuancePrice] = useState('0');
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
    const price = parseFloat(issuancePrice);
    const web3 = new Web3();

    // Check for duplicate token IDs in the batch
    const tokenIdMap = new Map();
    const duplicateTokenIds = [];
    for (let i = 0; i < diplomaData.length; i++) {
      const diploma = diplomaData[i];
      const graduationYear = parseInt(diploma.graduationYear);
      const majorCode = parseInt(diploma.majorCode);
      const studentId = parseInt(diploma.studentId);
      
      // Generate token ID (same logic as smart contract)
      const tokenId = (graduationYear * 1000000) + (majorCode * 10000) + studentId;
      
      if (tokenIdMap.has(tokenId)) {
        duplicateTokenIds.push({
          index: i + 1,
          tokenId: tokenId,
          studentName: diploma.studentName,
          existingIndex: tokenIdMap.get(tokenId) + 1
        });
      } else {
        tokenIdMap.set(tokenId, i);
      }
    }

    if (duplicateTokenIds.length > 0) {
      const duplicateList = duplicateTokenIds.map(d => 
        `Row ${d.index} (${d.studentName}): Token ID ${d.tokenId} conflicts with Row ${d.existingIndex}`
      ).join('\n');
      setError(`Duplicate token IDs found in batch:\n${duplicateList}\n\nPlease ensure each diploma has unique graduationYear, majorCode, and studentId combination.`);
      return;
    }

    // Check balance and allowance for EACH recipient (not issuer)
    const recipientsWithIssues = [];
    for (const diploma of diplomaData) {
      if (!diploma.recipientAddress || !web3.utils.isAddress(diploma.recipientAddress)) {
        recipientsWithIssues.push({
          address: diploma.recipientAddress || 'Invalid',
          issue: 'Invalid address'
        });
        continue;
      }

      const recipientData = recipientsData.get(diploma.recipientAddress.toLowerCase());
      if (!recipientData) {
        recipientsWithIssues.push({
          address: diploma.recipientAddress,
          issue: 'Balance/allowance data not loaded yet'
        });
        continue;
      }

      const recipientBalance = parseFloat(recipientData.balance);
      const recipientAllowance = parseFloat(recipientData.allowance);

      if (recipientBalance < price) {
        recipientsWithIssues.push({
          address: diploma.recipientAddress,
          issue: `Insufficient balance: ${recipientBalance.toFixed(2)} EDU (need ${price.toFixed(2)} EDU)`
        });
      } else if (recipientAllowance < price) {
        recipientsWithIssues.push({
          address: diploma.recipientAddress,
          issue: `Insufficient allowance: ${recipientAllowance.toFixed(2)} EDU (need ${price.toFixed(2)} EDU)`
        });
      }
    }

    if (recipientsWithIssues.length > 0) {
      const issuesList = recipientsWithIssues.map(r => 
        `${r.address.slice(0, 10)}...${r.address.slice(-8)}: ${r.issue}`
      ).join('\n');
      setError(`Some recipients have insufficient funds:\n${issuesList}`);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    setTxHash('');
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
      
      console.log('Batch issue result:', result);
      console.log('Token IDs received:', result.tokenIds);
      
      setTxHash(result.receipt.transactionHash || result.receipt.hash);
      
      // Map token IDs with diploma details
      const issuedDetails = diplomaData.map((diploma, index) => ({
        tokenId: result.tokenIds[index] || 'N/A',
        diplomaId: diploma.diplomaId,
        studentName: diploma.studentName,
        courseName: diploma.courseName,
        recipient: diploma.recipientAddress
      }));
      
      console.log('Issued diplomas details:', issuedDetails);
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
      
      // Extract error message
      let errorMessage = err.message || 'Failed to issue diplomas';
      
      // If it's an enhanced error from useContract, use the detailed message
      if (err.originalError) {
        errorMessage = err.message; // Already has detailed message
      } else if (err.receipt && (err.receipt.status === '0x0' || err.receipt.status === 0)) {
        // Transaction reverted - try to get more details
        if (err.reason) {
          errorMessage = `Transaction reverted: ${err.reason}`;
        } else {
          errorMessage = 'Transaction was reverted. This usually means:';
          errorMessage += '\n- One or more recipients have insufficient balance/allowance';
          errorMessage += '\n- One or more token IDs already exist (duplicate)';
          errorMessage += '\n- Invalid recipient address or empty metadata URI';
          errorMessage += '\n\nCheck the console for more details.';
        }
      }
      
      setError(errorMessage);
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
            <table style={{ width: '100%', minWidth: '1600px', tableLayout: 'auto' }}>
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
                  <th>Grad Year</th>
                  <th>Major Code</th>
                  <th>Student ID</th>
                  <th>Token ID</th>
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
                  
                  // Calculate token ID (same logic as smart contract)
                  const graduationYear = parseInt(diploma.graduationYear) || 0;
                  const majorCode = parseInt(diploma.majorCode) || 0;
                  const studentId = parseInt(diploma.studentId) || 0;
                  const calculatedTokenId = graduationYear && majorCode !== undefined && studentId !== undefined
                    ? (graduationYear * 1000000) + (majorCode * 10000) + studentId
                    : 'N/A';

                  return (
                  <tr key={index} className={(!hasBalance || !hasAllowance) && recipientData ? 'warning-row' : ''}>
                    <td style={{ padding: '12px', minWidth: '50px', textAlign: 'center' }}>{index + 1}</td>
                    <td style={{ minWidth: '180px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.recipientAddress}
                          onChange={(e) => updateEntry(index, 'recipientAddress', e.target.value)}
                          placeholder="0x..."
                          disabled={loading}
                          style={{ width: '100%', minWidth: '160px', padding: '8px' }}
                        />
                      ) : (
                        <span className="address-cell" style={{ wordBreak: 'break-all', display: 'block', padding: '4px 0' }}>{diploma.recipientAddress}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '100px' }}>
                      {recipientData ? (
                        <span className={hasBalance ? 'sufficient' : 'insufficient'} style={{ display: 'block', padding: '4px 0' }}>
                          {recipientBalance.toFixed(2)} EDU
                        </span>
                      ) : (
                        <span className="text-muted" style={{ display: 'block', padding: '4px 0' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '100px' }}>
                      {recipientData ? (
                        <span className={hasAllowance ? 'sufficient' : 'insufficient'} style={{ display: 'block', padding: '4px 0' }}>
                          {recipientAllowance.toFixed(2)} EDU
                        </span>
                      ) : (
                        <span className="text-muted" style={{ display: 'block', padding: '4px 0' }}>-</span>
                      )}
                    </td>
                    <td style={{ minWidth: '150px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.studentName}
                          onChange={(e) => updateEntry(index, 'studentName', e.target.value)}
                          placeholder="Student Name"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '130px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ wordBreak: 'break-word', display: 'block', padding: '4px 0' }}>{diploma.studentName}</span>
                      )}
                    </td>
                    <td style={{ minWidth: '180px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.courseName}
                          onChange={(e) => updateEntry(index, 'courseName', e.target.value)}
                          placeholder="Course Name"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '160px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ wordBreak: 'break-word', display: 'block', padding: '4px 0' }}>{diploma.courseName}</span>
                      )}
                    </td>
                    <td style={{ minWidth: '180px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.institution}
                          onChange={(e) => updateEntry(index, 'institution', e.target.value)}
                          placeholder="Institution"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '160px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ wordBreak: 'break-word', display: 'block', padding: '4px 0' }}>{diploma.institution}</span>
                      )}
                    </td>
                    <td style={{ minWidth: '140px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="text"
                          value={diploma.diplomaId}
                          onChange={(e) => updateEntry(index, 'diplomaId', e.target.value)}
                          placeholder="Diploma ID"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '120px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ wordBreak: 'break-word', display: 'block', padding: '4px 0' }}>{diploma.diplomaId}</span>
                      )}
                    </td>
                    <td style={{ minWidth: '140px', padding: '12px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="date"
                          value={diploma.issueDate}
                          onChange={(e) => updateEntry(index, 'issueDate', e.target.value)}
                          disabled={loading}
                          style={{ width: '100%', minWidth: '120px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ display: 'block', padding: '4px 0' }}>{diploma.issueDate}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '100px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="number"
                          value={diploma.graduationYear}
                          onChange={(e) => updateEntry(index, 'graduationYear', e.target.value)}
                          placeholder="2025"
                          min="2000"
                          max="9999"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '90px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ display: 'block', padding: '4px 0' }}>{diploma.graduationYear || '-'}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '90px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="number"
                          value={diploma.majorCode}
                          onChange={(e) => updateEntry(index, 'majorCode', e.target.value)}
                          placeholder="14"
                          min="0"
                          max="99"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '80px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ display: 'block', padding: '4px 0' }}>{diploma.majorCode || '-'}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '100px' }}>
                      {activeTab === 'manual' ? (
                        <input
                          type="number"
                          value={diploma.studentId}
                          onChange={(e) => updateEntry(index, 'studentId', e.target.value)}
                          placeholder="59"
                          min="0"
                          max="9999"
                          disabled={loading}
                          style={{ width: '100%', minWidth: '90px', padding: '8px' }}
                        />
                      ) : (
                        <span style={{ display: 'block', padding: '4px 0' }}>{diploma.studentId || '-'}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', minWidth: '120px' }}>
                      <span className="token-id-display" style={{ display: 'block', padding: '4px 0' }} title={`Format: YYYYMMSSSS = ${graduationYear}${String(majorCode).padStart(2, '0')}${String(studentId).padStart(4, '0')}`}>
                        {calculatedTokenId !== 'N/A' ? calculatedTokenId : '-'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', minWidth: '80px', textAlign: 'center' }}>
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
                        <td><strong>#{diploma.tokenId !== 'N/A' ? diploma.tokenId : 'Processing...'}</strong></td>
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

