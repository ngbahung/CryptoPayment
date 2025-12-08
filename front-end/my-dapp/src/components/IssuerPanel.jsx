// import React, { useState, useEffect, useCallback, useMemo } from 'react';
// import Web3 from 'web3';
// import { formatTokenAmount, parseTokenAmount } from '../utils/contractHelpers';
// import { getEtherscanUrl, getEtherscanTokenUrl } from '../utils/constants';
// import { getIpfsUrl } from '../services/ipfsService';
// import { exportDiplomasToCSV, getExportSummary } from '../utils/csvExport';
// import { 
//   parseTokenDistributionCSV,
//   downloadTokenDistributionCSVTemplate,
//   validateTokenDistributionBatch 
// } from '../utils/csvParser';
// import DiplomaManagerArtifact from '../contracts/DiplomaManager.json';
// import { 
//   applyAllFilters, 
//   extractUniqueValues, 
//   createEmptyFilters,
//   getActiveFilterCount 
// } from '../utils/diplomaFilters';

// const IssuerPanel = ({ 
//   account,
//   isIssuer,
//   setIssuancePrice,
//   getIssuancePrice,
//   addIssuer,
//   removeIssuer,
//   revokeDiploma,
//   getAllDiplomas,
//   transferEDUTokens,
//   getEDUBalance,
//   isCorrectNetwork,
//   getIssuersWithStats
// }) => {
//   const [activeSection, setActiveSection] = useState('distribute');
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [success, setSuccess] = useState('');
//   const [txHash, setTxHash] = useState('');

//   // Pricing state
//   const [currentPrice, setCurrentPrice] = useState('0');
//   const [newPrice, setNewPrice] = useState('');

//   // Issuer management state
//   const [issuerAddress, setIssuerAddress] = useState('');
//   const [addingIssuer, setAddingIssuer] = useState(false);
//   const [removingIssuer, setRemovingIssuer] = useState(false);

//   // Token distribution state
//   const [studentWalletAddress, setStudentWalletAddress] = useState('');
//   const [tokenAmount, setTokenAmount] = useState('');
//   const [issuerBalance, setIssuerBalance] = useState('0');
  
//   // Batch token distribution state
//   const [csvData, setCsvData] = useState([]);
//   const [csvErrors, setCsvErrors] = useState([]);
//   const [defaultTokenAmount, setDefaultTokenAmount] = useState('');
//   const [batchProgress, setBatchProgress] = useState(0);
//   const [currentBatchIndex, setCurrentBatchIndex] = useState(0);
//   const [batchStatus, setBatchStatus] = useState(''); // 'idle', 'processing', 'completed'
//   const [batchResults, setBatchResults] = useState({ success: [], failed: [] });
//   const [showBatchResults, setShowBatchResults] = useState(false);
//   const [distributeTab, setDistributeTab] = useState('single'); // 'single' or 'batch'

//   // Revoke diploma state
//   const [revokeTokenId, setRevokeTokenId] = useState('');

//   // Diploma management state
//   const [allDiplomas, setAllDiplomas] = useState([]);
//   const [diplomasLoading, setDiplomasLoading] = useState(false);
//   const [diplomasProgress, setDiplomasProgress] = useState(0);
//   const [diplomasError, setDiplomasError] = useState('');
//   const [filters, setFilters] = useState(createEmptyFilters());
//   const [showFilters, setShowFilters] = useState(false);
//   const [searchDebounce, setSearchDebounce] = useState('');
//   const [currentPage, setCurrentPage] = useState(1);
//   const [itemsPerPage, setItemsPerPage] = useState(25);

//   // Issuer list state
//   const [issuers, setIssuers] = useState([]);
//   const [issuersLoading, setIssuersLoading] = useState(false);
//   const [issuersError, setIssuersError] = useState('');

//   // Fetch current price
//   useEffect(() => {
//     const fetchPrice = async () => {
//       if (!isCorrectNetwork) return;
      
//       try {
//         const price = await getIssuancePrice();
//         setCurrentPrice(formatTokenAmount(price));
//       } catch (err) {
//         console.error('Error fetching price:', err);
//       }
//     };

//     fetchPrice();
//   }, [getIssuancePrice, isCorrectNetwork]);

//   // Fetch Issuer balance
//   useEffect(() => {
//     const fetchBalance = async () => {
//       if (!account || !isCorrectNetwork || !getEDUBalance) return;
      
//       try {
//         const balance = await getEDUBalance(account);
//         setIssuerBalance(formatTokenAmount(balance));
//       } catch (err) {
//         console.error('Error fetching Issuer balance:', err);
//       }
//     };

//     fetchBalance();
//     // Refresh balance every 10 seconds
//     const interval = setInterval(fetchBalance, 10000);
//     return () => clearInterval(interval);
//   }, [account, getEDUBalance, isCorrectNetwork]);

//   const resetMessages = () => {
//     setError('');
//     setSuccess('');
//     setTxHash('');
//   };

//   const handleSetPrice = async (e) => {
//     e.preventDefault();
//     resetMessages();

//     if (!newPrice || parseFloat(newPrice) <= 0) {
//       setError('Please enter a valid price');
//       return;
//     }

//     setLoading(true);

//     try {
//       const priceInWei = parseTokenAmount(newPrice);
//       const receipt = await setIssuancePrice(priceInWei);
      
//       setTxHash(receipt.transactionHash);
//       setSuccess(`Issuance price updated to ${newPrice} EDU`);
//       setNewPrice('');
      
//       // Refresh current price
//       const updatedPrice = await getIssuancePrice();
//       setCurrentPrice(formatTokenAmount(updatedPrice));
//     } catch (err) {
//       console.error('Error setting price:', err);
//       setError(err.message || 'Failed to update price');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleAddIssuer = async (e) => {
//     e.preventDefault();
//     resetMessages();

//     const web3 = new Web3();
//     if (!web3.utils.isAddress(issuerAddress)) {
//       setError('Invalid address format');
//       return;
//     }

//     setAddingIssuer(true);

//     try {
//       const receipt = await addIssuer(issuerAddress);
      
//       setTxHash(receipt.transactionHash);
//       setSuccess(`Successfully granted ISSUER_ROLE to ${issuerAddress}`);
//       setIssuerAddress('');
      
//       // Wait for transaction to be confirmed on blockchain, then refresh
//       // Give it more time for the transaction to be mined and events to be indexed
//       console.log('[IssuerPanel] Waiting for transaction to be confirmed before refreshing issuers...');
//       setTimeout(() => {
//         console.log('[IssuerPanel] Refreshing issuers list after adding new issuer:', issuerAddress);
//         fetchedIssuersRef.current = false; // Reset to allow re-fetch
//         fetchAllIssuers(true); // Force refresh
//       }, 5000); // Increased to 5 seconds to allow for event indexing
//     } catch (err) {
//       console.error('Error adding issuer:', err);
//       setError(err.message || 'Failed to add issuer');
//     } finally {
//       setAddingIssuer(false);
//     }
//   };

//   const handleRemoveIssuer = async (e) => {
//     e.preventDefault();
//     resetMessages();

//     const web3 = new Web3();
//     if (!web3.utils.isAddress(issuerAddress)) {
//       setError('Invalid address format');
//       return;
//     }

//     setRemovingIssuer(true);

//     try {
//       const receipt = await removeIssuer(issuerAddress);
      
//       setTxHash(receipt.transactionHash);
//       setSuccess(`Successfully revoked ISSUER_ROLE from ${issuerAddress}`);
//       setIssuerAddress('');
      
//       // Wait a bit for the transaction to be confirmed on blockchain
//       // Then refresh issuers list
//       setTimeout(() => {
//         fetchedIssuersRef.current = false; // Reset to allow re-fetch
//         fetchAllIssuers(true); // Force refresh
//       }, 2000); // Wait 2 seconds for blockchain confirmation
//     } catch (err) {
//       console.error('Error removing issuer:', err);
//       setError(err.message || 'Failed to remove issuer');
//     } finally {
//       setRemovingIssuer(false);
//     }
//   };

//   // Handle removing issuer from table
//   const handleRemoveIssuerFromTable = (address) => {
//     resetMessages();
    
//     // Pre-fill the form with the address
//     setIssuerAddress(address);
    
//     // Scroll to the form
//     const formElement = document.querySelector('.Issuer-form');
//     if (formElement) {
//       formElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      
//       // Highlight the input field
//       const inputElement = document.getElementById('issuerAddress');
//       if (inputElement) {
//         inputElement.focus();
//         inputElement.style.border = '2px solid #ffc107';
//         setTimeout(() => {
//           inputElement.style.border = '';
//         }, 2000);
//       }
//     }
    
//     setSuccess(`Address pre-filled. Click "Remove Issuer" to confirm removal.`);
//   };

//   // Handle viewing diplomas issued by a specific issuer
//   const handleViewIssuerDiplomas = (issuerAddress) => {
//     resetMessages();
    
//     // Switch to diplomas section
//     setActiveSection('diplomas');
    
//     // Set issuer filter
//     setFilters(prev => ({ ...prev, issuerAddress: issuerAddress.toLowerCase() }));
    
//     // Show filters panel if not already visible
//     setShowFilters(true);
    
//     // If diplomas haven't been loaded yet, fetch them
//     if (allDiplomas.length === 0 && !diplomasLoading) {
//       fetchAllDiplomas();
//     }
    
//     setSuccess(`Filtering diplomas by issuer: ${issuerAddress.slice(0, 10)}...${issuerAddress.slice(-8)}`);
//   };

//   const handleTransferTokens = async (e) => {
//     e.preventDefault();
//     resetMessages();

//     const web3 = new Web3();
//     if (!web3.utils.isAddress(studentWalletAddress)) {
//       setError('Invalid wallet address format');
//       return;
//     }

//     if (!tokenAmount || parseFloat(tokenAmount) <= 0) {
//       setError('Please enter a valid token amount');
//       return;
//     }

//     const amountFloat = parseFloat(tokenAmount);
//     const balanceFloat = parseFloat(IssuerBalance);

//     if (balanceFloat < amountFloat) {
//       setError(`Insufficient balance. You have ${balanceFloat.toFixed(2)} EDU but trying to transfer ${amountFloat} EDU`);
//       return;
//     }

//     setLoading(true);

//     try {
//       const amountInWei = parseTokenAmount(tokenAmount);
//       const receipt = await transferEDUTokens(studentWalletAddress, amountInWei);
      
//       setTxHash(receipt.transactionHash);
//       setSuccess(`Successfully transferred ${tokenAmount} EDU tokens to ${studentWalletAddress.slice(0, 6)}...${studentWalletAddress.slice(-4)}`);
//       setStudentWalletAddress('');
//       setTokenAmount('');
      
//       // Refresh Issuer balance
//       if (getEDUBalance) {
//         const balance = await getEDUBalance(account);
//         setAdminBalance(formatTokenAmount(balance));
//       }
//     } catch (err) {
//       console.error('Error transferring tokens:', err);
//       setError(err.message || 'Failed to transfer tokens');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleCSVUpload = async (e) => {
//     const file = e.target.files[0];
//     if (!file) return;

//     try {
//       setLoading(true);
//       resetMessages();
//       setCsvErrors([]);
//       setCsvData([]);
//       setBatchResults({ success: [], failed: [] });
//       setShowBatchResults(false);

//       const { data, errors } = await parseTokenDistributionCSV(file);
      
//       if (errors.length > 0) {
//         setCsvErrors(errors);
//         setError(`Found ${errors.length} error(s) in CSV file. Please fix them and try again.`);
//         setCsvData([]);
//       } else {
//         setCsvData(data);
//         setSuccess(`Successfully loaded ${data.length} student(s) from CSV`);
//         setTimeout(() => setSuccess(''), 3000);
//       }
//     } catch (err) {
//       console.error('Error parsing CSV:', err);
//       setError('Failed to parse CSV file: ' + err.message);
//       setCsvData([]);
//     } finally {
//       setLoading(false);
//       // Reset file input
//       e.target.value = '';
//     }
//   };

//   const handleClearCSV = () => {
//     setCsvData([]);
//     setCsvErrors([]);
//     setDefaultTokenAmount('');
//     setBatchProgress(0);
//     setBatchStatus('idle');
//     setBatchResults({ success: [], failed: [] });
//     setShowBatchResults(false);
//     resetMessages();
//   };

//   const handleBatchTransfer = async () => {
//     resetMessages();
//     setShowBatchResults(false);

//     if (csvData.length === 0) {
//       setError('No CSV data loaded. Please upload a CSV file first.');
//       return;
//     }

//     // Validate batch data
//     const validation = validateTokenDistributionBatch(csvData, defaultTokenAmount || null);
    
//     if (!validation.isValid && validation.errors.some(err => !err.startsWith('Warning:'))) {
//       setError(`Validation failed: ${validation.errors.filter(err => !err.startsWith('Warning:')).join('; ')}`);
//       if (validation.errors.some(err => err.startsWith('Warning:'))) {
//         setCsvErrors(validation.errors.filter(err => err.startsWith('Warning:')));
//       }
//       return;
//     }

//     const balanceFloat = parseFloat(adminBalance);
//     const totalAmountFloat = parseFloat(validation.totalAmount);

//     if (balanceFloat < totalAmountFloat) {
//       setError(`Insufficient balance. You have ${balanceFloat.toFixed(2)} EDU but need ${totalAmountFloat} EDU for this batch`);
//       return;
//     }

//     // Confirm before proceeding
//     const confirmMessage = `You are about to transfer ${validation.totalAmount} EDU tokens to ${csvData.length} student(s). Continue?`;
//     if (!window.confirm(confirmMessage)) {
//       return;
//     }

//     setBatchStatus('processing');
//     setBatchProgress(0);
//     setCurrentBatchIndex(0);
//     setBatchResults({ success: [], failed: [] });
//     setLoading(true);

//     const successResults = [];
//     const failedResults = [];
//     const totalRows = csvData.length;

//     try {
//       for (let i = 0; i < csvData.length; i++) {
//         const row = csvData[i];
//         const amountStr = row.tokenAmount || defaultTokenAmount;
        
//         // Update current index for display
//         setCurrentBatchIndex(i + 1);
        
//         if (!amountStr || parseFloat(amountStr) <= 0) {
//           failedResults.push({
//             address: row.studentAddress,
//             amount: amountStr || 'N/A',
//             error: 'Invalid token amount',
//             rowNumber: row.rowNumber
//           });
//           setBatchProgress(Math.round(((i + 1) / totalRows) * 100));
//           continue;
//         }

//         try {
//           const amountInWei = parseTokenAmount(amountStr);
//           const receipt = await transferEDUTokens(row.studentAddress, amountInWei);
          
//           successResults.push({
//             address: row.studentAddress,
//             amount: amountStr,
//             txHash: receipt.transactionHash,
//             rowNumber: row.rowNumber
//           });

//           // Small delay to avoid overwhelming the network
//           await new Promise(resolve => setTimeout(resolve, 1000));
//         } catch (err) {
//           console.error(`Error transferring to ${row.studentAddress}:`, err);
//           failedResults.push({
//             address: row.studentAddress,
//             amount: amountStr,
//             error: err.message || 'Transfer failed',
//             rowNumber: row.rowNumber
//           });
//         }

//         setBatchProgress(Math.round(((i + 1) / totalRows) * 100));
//       }

//       setBatchResults({ success: successResults, failed: failedResults });
//       setBatchStatus('completed');
//       setShowBatchResults(true);

//       // Show summary
//       if (failedResults.length === 0) {
//         setSuccess(`Successfully transferred tokens to all ${successResults.length} student(s)!`);
//       } else {
//         setSuccess(`Batch transfer completed: ${successResults.length} successful, ${failedResults.length} failed`);
//       }

//       // Refresh admin balance
//       if (getEDUBalance) {
//         const balance = await getEDUBalance(account);
//         setAdminBalance(formatTokenAmount(balance));
//       }
//     } catch (err) {
//       console.error('Error in batch transfer:', err);
//       setError('Batch transfer encountered an error: ' + err.message);
//       setBatchStatus('idle');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleRevokeDiploma = async (e) => {
//     e.preventDefault();
//     resetMessages();

//     if (!revokeTokenId || parseInt(revokeTokenId) <= 0) {
//       setError('Please enter a valid token ID');
//       return;
//     }

//     setLoading(true);

//     try {
//       const receipt = await revokeDiploma(parseInt(revokeTokenId));
      
//       setTxHash(receipt.transactionHash);
//       setSuccess(`Successfully revoked diploma #${revokeTokenId}`);
//       setRevokeTokenId('');
      
//       // Refresh diplomas if we're on that section
//       if (activeSection === 'diplomas') {
//         fetchedSectionRef.current = null;
//         fetchAllDiplomas();
//       }
//     } catch (err) {
//       console.error('Error revoking diploma:', err);
//       setError(err.message || 'Failed to revoke diploma');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Ref to track if fetch is in progress to prevent multiple simultaneous fetches
//   const isFetchingRef = React.useRef(false);

//   // Fetch all diplomas
//   const fetchAllDiplomas = useCallback(async () => {
//     if (!getAllDiplomas || isFetchingRef.current) return;

//     isFetchingRef.current = true;
//     setDiplomasLoading(true);
//     setDiplomasError('');
//     setDiplomasProgress(0);

//     try {
//       // Throttle progress updates to reduce re-renders
//       let lastProgressUpdate = 0;
//       const progressUpdateInterval = 500; // Update at most every 500ms to reduce re-renders
//       let rafId = null;

//       const diplomas = await getAllDiplomas((progress) => {
//         const now = Date.now();
//         // Update immediately on 100% or if enough time has passed
//         if (progress === 100) {
//           if (rafId) cancelAnimationFrame(rafId);
//           setDiplomasProgress(progress);
//         } else if (now - lastProgressUpdate >= progressUpdateInterval) {
//           // Use requestAnimationFrame to batch updates with browser's paint cycle
//           if (rafId) cancelAnimationFrame(rafId);
//           rafId = requestAnimationFrame(() => {
//             setDiplomasProgress(progress);
//             lastProgressUpdate = now;
//           });
//         }
//       });

//       setAllDiplomas(diplomas);
//       setDiplomasProgress(100);
//     } catch (err) {
//       console.error('Error fetching diplomas:', err);
//       setDiplomasError(err.message || 'Failed to fetch diplomas');
//     } finally {
//       setDiplomasLoading(false);
//       isFetchingRef.current = false;
//     }
//   }, [getAllDiplomas]);

//   // Track if we've fetched for current section to prevent multiple fetches
//   const fetchedSectionRef = React.useRef(null);
  
//   // Fetch diplomas when section becomes active (only once per section activation)
//   useEffect(() => {
//     // Reset when switching away from diplomas section
//     if (activeSection !== 'diplomas') {
//       fetchedSectionRef.current = null;
//       return;
//     }

//     // Only fetch once when entering diplomas section, and only if not already loading/fetching
//     if (activeSection === 'diplomas' && 
//         fetchedSectionRef.current !== 'diplomas' &&
//         !diplomasLoading && 
//         !isFetchingRef.current) {
//       // Check if we have data - if not, fetch
//       if (allDiplomas.length === 0) {
//         fetchedSectionRef.current = 'diplomas';
//         fetchAllDiplomas();
//       } else {
//         // Mark as fetched even if we already have data
//         fetchedSectionRef.current = 'diplomas';
//       }
//     }
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [activeSection]); // Only depend on activeSection to prevent infinite loops

//   // Ref to track if fetch is in progress to prevent multiple simultaneous fetches
//   const isFetchingIssuersRef = React.useRef(false);

//   // Fetch all issuers with stats
//   const fetchAllIssuers = useCallback(async (forceRefresh = false) => {
//     console.log('[AdminPanel] fetchAllIssuers called', { 
//       forceRefresh, 
//       getIssuersWithStatsAvailable: !!getIssuersWithStats,
//       isFetching: isFetchingIssuersRef.current 
//     });

//     if (!getIssuersWithStats) {
//       const errorMsg = 'getIssuersWithStats function is not available. Please check your connection and ensure the contract is properly initialized.';
//       console.error('[AdminPanel]', errorMsg);
//       setIssuersError(errorMsg);
//       setIssuers([]);
//       return;
//     }

//     // Prevent multiple simultaneous fetches
//     if (isFetchingIssuersRef.current && !forceRefresh) {
//       console.log('[AdminPanel] Issuer fetch already in progress, skipping...');
//       return;
//     }

//     console.log('[AdminPanel] Starting issuer fetch...', { forceRefresh });
//     isFetchingIssuersRef.current = true;
//     setIssuersLoading(true);
//     setIssuersError('');

//     try {
//       console.log('[AdminPanel] Calling getIssuersWithStats...');
//       const startTime = Date.now();
//       const issuersData = await getIssuersWithStats();
//       const fetchTime = Date.now() - startTime;
//       console.log('[AdminPanel] getIssuersWithStats completed', { 
//         fetchTime: `${fetchTime}ms`,
//         dataType: typeof issuersData,
//         isArray: Array.isArray(issuersData),
//         dataLength: Array.isArray(issuersData) ? issuersData.length : 'N/A',
//         data: issuersData
//       });
      
//       if (Array.isArray(issuersData)) {
//         console.log('[AdminPanel] Setting issuers state', { count: issuersData.length });
//         // Log first issuer structure to see what we're working with (avoid BigInt serialization issues)
//         if (issuersData.length > 0) {
//           const firstIssuer = issuersData[0];
//           console.log('[AdminPanel] First issuer sample:', {
//             address: firstIssuer.address,
//             dateAdded: firstIssuer.dateAdded,
//             isActive: firstIssuer.isActive,
//             diplomasIssued: firstIssuer.diplomasIssued,
//             isDeployer: firstIssuer.isDeployer,
//             keys: Object.keys(firstIssuer)
//           });
//         }
//         setIssuers(issuersData);
        
//         if (issuersData.length === 0) {
//           console.log('[AdminPanel] No issuers found - this is normal if no issuers have been added yet');
//           setIssuersError(''); // Don't set error for empty list - show empty state instead
//         } else {
//           console.log('[AdminPanel] Successfully loaded issuers', issuersData);
//           console.log('[AdminPanel] First issuer sample:', issuersData[0]);
//           setIssuersError(''); // Clear error if we got data
//         }
//       } else {
//         // Safely stringify without BigInt issues
//         let dataStr = 'N/A';
//         try {
//           dataStr = JSON.stringify(issuersData, (key, value) => 
//             typeof value === 'bigint' ? value.toString() : value
//           );
//         } catch (e) {
//           dataStr = String(issuersData);
//         }
//         const errorMsg = `Invalid data format received. Expected array, got: ${typeof issuersData}. Data: ${dataStr}`;
//         console.error('[AdminPanel]', errorMsg);
//         setIssuersError('Invalid data format received from the API. Check console for details.');
//         setIssuers([]);
//       }
//     } catch (err) {
//       const errorMsg = err.message || 'Failed to fetch issuers. Please try refreshing.';
//       console.error('[AdminPanel] Error fetching issuers:', err);
//       console.error('[AdminPanel] Error stack:', err.stack);
//       setIssuersError(`${errorMsg}\n\nCheck browser console (F12) for more details.`);
//       setIssuers([]);
//     } finally {
//       setIssuersLoading(false);
//       isFetchingIssuersRef.current = false;
//       console.log('[AdminPanel] Fetch completed, loading state reset');
//     }
//   }, [getIssuersWithStats]);

//   // Track if we've fetched issuers for this section
//   const fetchedIssuersRef = React.useRef(false);


//   // Fetch issuers when section becomes active
//   useEffect(() => {
//     console.log('[AdminPanel] useEffect triggered', { 
//       activeSection, 
//       fetched: fetchedIssuersRef.current,
//       loading: issuersLoading,
//       fetching: isFetchingIssuersRef.current,
//       hasFunction: !!getIssuersWithStats
//     });

//     // Reset when switching away from issuers section
//     if (activeSection !== 'issuers') {
//       if (fetchedIssuersRef.current) {
//         console.log('[AdminPanel] Switching away from issuers section, resetting ref');
//       }
//       fetchedIssuersRef.current = false;
//       return;
//     }

//     // Fetch when entering issuers section for the first time
//     if (activeSection === 'issuers' && 
//         !fetchedIssuersRef.current && 
//         !issuersLoading && 
//         !isFetchingIssuersRef.current) {
//       if (!getIssuersWithStats) {
//         console.warn('[AdminPanel] Issuers section active but getIssuersWithStats is not available');
//         setIssuersError('getIssuersWithStats function is not available. Please check your connection and ensure the contract is properly initialized.');
//         return;
//       }
      
//       console.log('[AdminPanel] Issuers section activated, fetching data...');
//       fetchedIssuersRef.current = true;
//       // Use setTimeout to ensure state is ready
//       setTimeout(() => {
//         fetchAllIssuers();
//       }, 100);
//     }
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [activeSection]); // Only depend on activeSection to prevent infinite loops

//   // Debounce search input
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setFilters(prev => ({ ...prev, searchQuery: searchDebounce }));
//       setCurrentPage(1); // Reset to first page on search
//     }, 300);

//     return () => clearTimeout(timer);
//   }, [searchDebounce]);

//   // Apply filters and get filtered diplomas
//   const filteredDiplomas = useMemo(() => {
//     return applyAllFilters(allDiplomas, filters);
//   }, [allDiplomas, filters]);

//   // Paginate filtered diplomas
//   const paginatedDiplomas = useMemo(() => {
//     const startIndex = (currentPage - 1) * itemsPerPage;
//     const endIndex = startIndex + itemsPerPage;
//     return filteredDiplomas.slice(startIndex, endIndex);
//   }, [filteredDiplomas, currentPage, itemsPerPage]);

//   const totalPages = Math.ceil(filteredDiplomas.length / itemsPerPage);

//   // Get unique institutions and courses for filters
//   const uniqueInstitutions = useMemo(() => extractUniqueValues(allDiplomas, 'institution'), [allDiplomas]);
//   const uniqueCourses = useMemo(() => extractUniqueValues(allDiplomas, 'course'), [allDiplomas]);

//   // Filter handlers
//   const handleSearchChange = (e) => {
//     setSearchDebounce(e.target.value);
//   };

//   const handleClearSearch = () => {
//     setSearchDebounce('');
//     setFilters(prev => ({ ...prev, searchQuery: '' }));
//   };

//   const handleFilterChange = (key, value) => {
//     setFilters(prev => ({ ...prev, [key]: value }));
//     setCurrentPage(1);
//   };

//   const handleClearFilters = () => {
//     setFilters(createEmptyFilters());
//     setSearchDebounce('');
//     setCurrentPage(1);
//   };

//   const handleRemoveFilter = (key, value = null) => {
//     if (key === 'institutions' || key === 'courses') {
//       setFilters(prev => ({
//         ...prev,
//         [key]: prev[key].filter(item => item !== value)
//       }));
//     } else if (key === 'issuerAddress') {
//       setFilters(prev => ({ ...prev, [key]: null }));
//     } else {
//       setFilters(prev => ({ ...prev, [key]: key === 'validityFilter' ? 'all' : null }));
//     }
//     setCurrentPage(1);
//   };

//   const handleExportCSV = () => {
//     if (filteredDiplomas.length === 0) {
//       setError('No diplomas to export');
//       return;
//     }

//     const success = exportDiplomasToCSV(filteredDiplomas);
//     if (success) {
//       const summary = getExportSummary(filteredDiplomas);
//       setSuccess(`Exported ${summary.total} diplomas to CSV (${summary.valid} valid, ${summary.revoked} revoked)`);
//     } else {
//       setError('Failed to export diplomas');
//     }
//   };

//   const activeFilterCount = getActiveFilterCount(filters);

//   if (!isCorrectNetwork) {
//     return (
//       <div className="admin-panel">
//         <div className="alert alert-warning">
//           <p>Please switch to Sepolia network to access admin functions</p>
//         </div>
//       </div>
//     );
//   }

//   if (!isAdmin) {
//     return (
//       <div className="admin-panel">
//         <div className="alert alert-error">
//           <h3>Access Denied</h3>
//           <p>You do not have ADMIN_ROLE. This section is only accessible to system administrators.</p>
//           <p className="access-info">
//             If you believe you should have admin access, please contact the system owner to grant you the ADMIN_ROLE.
//           </p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="admin-panel">
//       <h2>Admin Panel</h2>
//       <p className="section-description">
//         Manage system settings, authorized issuers, and diplomas
//       </p>

//       <div className="admin-nav">
//         <button
//           className={`admin-nav-btn ${activeSection === 'distribute' ? 'active' : ''}`}
//           onClick={() => setActiveSection('distribute')}
//         >
//           Distribute Tokens
//         </button>
//         <button
//           className={`admin-nav-btn ${activeSection === 'pricing' ? 'active' : ''}`}
//           onClick={() => setActiveSection('pricing')}
//         >
//           Pricing
//         </button>
//         <button
//           className={`admin-nav-btn ${activeSection === 'issuers' ? 'active' : ''}`}
//           onClick={() => setActiveSection('issuers')}
//         >
//           Manage Issuers
//         </button>
//         <button
//           className={`admin-nav-btn ${activeSection === 'revoke' ? 'active' : ''}`}
//           onClick={() => setActiveSection('revoke')}
//         >
//           Revoke Diplomas
//         </button>
//         <button
//           className={`admin-nav-btn ${activeSection === 'diplomas' ? 'active' : ''}`}
//           onClick={() => setActiveSection('diplomas')}
//         >
//           Manage Diplomas
//         </button>
//       </div>

//       <div className="admin-content">
//         {/* Token Distribution Section */}
//         {activeSection === 'distribute' && (
//           <div className="admin-section">
//             <h3>Distribute EDU Tokens to Students</h3>
//             <p className="section-info">
//               Transfer EDU tokens from your admin wallet to student wallets. Students need EDU tokens to pay for diploma issuance.
//             </p>

//             <div className="current-balance-card">
//               <span className="label">Your EDU Balance:</span>
//               <span className="value">{parseFloat(adminBalance).toFixed(2)} EDU</span>
//             </div>

//             {/* Tab Navigation */}
//             <div className="admin-nav" style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
//               <button
//                 className={`admin-nav-btn ${distributeTab === 'single' ? 'active' : ''}`}
//                 onClick={() => setDistributeTab('single')}
//                 disabled={batchStatus === 'processing'}
//               >
//                 Single Transfer
//               </button>
//               <button
//                 className={`admin-nav-btn ${distributeTab === 'batch' ? 'active' : ''}`}
//                 onClick={() => setDistributeTab('batch')}
//                 disabled={batchStatus === 'processing'}
//               >
//                 Batch Transfer
//               </button>
//             </div>

//             {/* Single Transfer Tab */}
//             {distributeTab === 'single' && (
//               <div>
//                 <form onSubmit={handleTransferTokens} className="admin-form">
//                   <div className="form-group">
//                     <label htmlFor="studentWalletAddress">Student Wallet Address *</label>
//                     <input
//                       type="text"
//                       id="studentWalletAddress"
//                       value={studentWalletAddress}
//                       onChange={(e) => setStudentWalletAddress(e.target.value)}
//                       placeholder="0x..."
//                       disabled={loading || batchStatus === 'processing'}
//                       required
//                     />
//                     <small className="form-hint">
//                       Enter the MetaMask wallet address of the student
//                     </small>
//                   </div>

//                   <div className="form-group">
//                     <label htmlFor="tokenAmount">Token Amount (EDU) *</label>
//                     <input
//                       type="number"
//                       id="tokenAmount"
//                       value={tokenAmount}
//                       onChange={(e) => setTokenAmount(e.target.value)}
//                       placeholder="Enter amount to transfer"
//                       step="0.01"
//                       min="0"
//                       disabled={loading || batchStatus === 'processing'}
//                       required
//                     />
//                     <small className="form-hint">
//                       Recommended: Transfer enough tokens to cover diploma issuance fees (usually 100+ EDU)
//                     </small>
//                   </div>

//                   <button 
//                     type="submit" 
//                     className="btn btn-primary"
//                     disabled={loading || batchStatus === 'processing' || !studentWalletAddress || !tokenAmount}
//                   >
//                     {loading && batchStatus !== 'processing' ? (
//                       <>
//                         <span className="spinner"></span>
//                         Transferring...
//                       </>
//                     ) : (
//                       'Transfer EDU Tokens'
//                     )}
//                   </button>
//                 </form>
//               </div>
//             )}

//             {/* Batch Transfer Tab */}
//             {distributeTab === 'batch' && (
//               <div>
//                 <p className="section-info" style={{ marginBottom: '1rem' }}>
//                   Upload a CSV file to distribute tokens to multiple students at once. CSV format: studentAddress, tokenAmount (optional)
//                 </p>

//                 {/* Default Token Amount - Always visible */}
//                 <div className="form-group" style={{ marginBottom: '1rem' }}>
//                   <label htmlFor="defaultTokenAmount">Default Token Amount (EDU) *</label>
//                   <input
//                     type="number"
//                     id="defaultTokenAmount"
//                     value={defaultTokenAmount}
//                     onChange={(e) => setDefaultTokenAmount(e.target.value)}
//                     placeholder="Enter default amount for rows without tokenAmount"
//                     step="0.01"
//                     min="0"
//                     disabled={loading || batchStatus === 'processing'}
//                     required={csvData.length > 0 && csvData.some(row => !row.tokenAmount)}
//                   />
//                   <small className="form-hint">
//                     This amount will be used for rows that don't have tokenAmount specified in CSV
//                     {defaultTokenAmount && ` (Currently: ${defaultTokenAmount} EDU)`}
//                   </small>
//                 </div>

//                 {/* CSV Upload */}
//                 <div className="form-group" style={{ marginBottom: '1rem' }}>
//                   <label htmlFor="csvFile">CSV File *</label>
//                   <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
//                     <input
//                       type="file"
//                       id="csvFile"
//                       accept=".csv"
//                       onChange={handleCSVUpload}
//                       disabled={loading || batchStatus === 'processing'}
//                       style={{ flex: 1 }}
//                     />
//                     <button
//                       type="button"
//                       className="btn btn-secondary"
//                       onClick={downloadTokenDistributionCSVTemplate}
//                       disabled={loading || batchStatus === 'processing'}
//                     >
//                       Download Template
//                     </button>
//                   </div>
//                   <small className="form-hint">
//                     CSV must contain: studentAddress (required), tokenAmount (optional - will use default amount if not provided)
//                   </small>
//                 </div>

//               {/* CSV Errors */}
//               {csvErrors.length > 0 && (
//                 <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
//                   <strong>CSV Errors:</strong>
//                   <ul style={{ marginTop: '0.5rem', marginBottom: 0, paddingLeft: '1.5rem' }}>
//                     {csvErrors.slice(0, 10).map((error, idx) => (
//                       <li key={idx}>{error}</li>
//                     ))}
//                     {csvErrors.length > 10 && (
//                       <li>... and {csvErrors.length - 10} more error(s)</li>
//                     )}
//                   </ul>
//                 </div>
//               )}

//               {/* CSV Data Preview */}
//               {csvData.length > 0 && (
//                 <div style={{ marginBottom: '1rem' }}>
//                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
//                     <strong>Preview ({csvData.length} student(s)):</strong>
//                     <button
//                       type="button"
//                       className="btn btn-secondary btn-sm"
//                       onClick={handleClearCSV}
//                       disabled={loading || batchStatus === 'processing'}
//                     >
//                       Clear
//                     </button>
//                   </div>
//                   <div style={{ 
//                     maxHeight: '200px', 
//                     overflowY: 'auto', 
//                     border: '1px solid #ddd', 
//                     borderRadius: '4px',
//                     padding: '0.5rem'
//                   }}>
//                     <table style={{ width: '100%', fontSize: '0.9em' }}>
//                       <thead>
//                         <tr style={{ borderBottom: '1px solid #ddd' }}>
//                           <th style={{ padding: '0.5rem', textAlign: 'left' }}>Address</th>
//                           <th style={{ padding: '0.5rem', textAlign: 'right' }}>Amount</th>
//                         </tr>
//                       </thead>
//                       <tbody>
//                         {csvData.slice(0, 20).map((row, idx) => (
//                           <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
//                             <td style={{ padding: '0.5rem' }}>
//                               {row.studentAddress.slice(0, 8)}...{row.studentAddress.slice(-6)}
//                             </td>
//                             <td style={{ padding: '0.5rem', textAlign: 'right' }}>
//                               {row.tokenAmount || defaultTokenAmount || 'N/A'} EDU
//                             </td>
//                           </tr>
//                         ))}
//                         {csvData.length > 20 && (
//                           <tr>
//                             <td colSpan="2" style={{ padding: '0.5rem', textAlign: 'center', fontStyle: 'italic' }}>
//                               ... and {csvData.length - 20} more row(s)
//                             </td>
//                           </tr>
//                         )}
//                       </tbody>
//                     </table>
//                   </div>
//                 </div>
//               )}

//               {/* Batch Transfer Button */}
//               {csvData.length > 0 && (
//                 <button
//                   type="button"
//                   className="btn btn-primary"
//                   onClick={handleBatchTransfer}
//                   disabled={loading || batchStatus === 'processing' || (csvData.length > 0 && csvData.some(row => !row.tokenAmount) && !defaultTokenAmount)}
//                 >
//                   {batchStatus === 'processing' ? (
//                     <>
//                       <span className="spinner"></span>
//                       Processing... ({currentBatchIndex}/{csvData.length})
//                     </>
//                   ) : (
//                     `Batch Transfer to ${csvData.length} Student(s)`
//                   )}
//                 </button>
//               )}

//               {/* Batch Progress */}
//               {batchStatus === 'processing' && (
//                 <div style={{ marginTop: '1rem' }}>
//                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
//                     <strong>Đang thanh toán: {currentBatchIndex}/{csvData.length}</strong>
//                     <span>{batchProgress}%</span>
//                   </div>
//                   <div className="progress-bar" style={{ width: '100%', height: '24px', backgroundColor: '#f0f0f0', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
//                     <div 
//                       style={{ 
//                         width: `${batchProgress}%`, 
//                         height: '100%', 
//                         backgroundColor: '#4caf50',
//                         transition: 'width 0.3s ease',
//                         display: 'flex',
//                         alignItems: 'center',
//                         justifyContent: 'center',
//                         color: 'white',
//                         fontWeight: 'bold',
//                         fontSize: '0.9em'
//                       }}
//                     >
//                       {batchProgress > 10 && `${batchProgress}%`}
//                     </div>
//                   </div>
//                   <p style={{ marginTop: '0.5rem', textAlign: 'center', color: '#666' }}>
//                     Processing transfers...
//                   </p>
//                 </div>
//               )}

//               {/* Batch Results */}
//               {showBatchResults && batchStatus === 'completed' && (
//                 <div style={{ marginTop: '1rem' }}>
//                   <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
//                     <strong>Batch Transfer Completed!</strong>
//                     <p style={{ marginTop: '0.5rem', marginBottom: 0 }}>
//                       Successful: {batchResults.success.length} | Failed: {batchResults.failed.length}
//                     </p>
//                   </div>

//                   {batchResults.failed.length > 0 && (
//                     <div style={{ marginBottom: '1rem' }}>
//                       <strong>Failed Transfers ({batchResults.failed.length}):</strong>
//                       <div style={{ 
//                         maxHeight: '200px', 
//                         overflowY: 'auto', 
//                         border: '1px solid #ddd', 
//                         borderRadius: '4px',
//                         padding: '0.5rem',
//                         marginTop: '0.5rem'
//                       }}>
//                         <table style={{ width: '100%', fontSize: '0.9em' }}>
//                           <thead>
//                             <tr style={{ borderBottom: '1px solid #ddd' }}>
//                               <th style={{ padding: '0.5rem', textAlign: 'left' }}>Address</th>
//                               <th style={{ padding: '0.5rem', textAlign: 'left' }}>Error</th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {batchResults.failed.map((result, idx) => (
//                               <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
//                                 <td style={{ padding: '0.5rem' }}>
//                                   {result.address.slice(0, 8)}...{result.address.slice(-6)}
//                                 </td>
//                                 <td style={{ padding: '0.5rem', color: '#d32f2f' }}>
//                                   {result.error}
//                                 </td>
//                               </tr>
//                             ))}
//                           </tbody>
//                         </table>
//                       </div>
//                     </div>
//                   )}

//                   {batchResults.success.length > 0 && (
//                     <details style={{ marginTop: '1rem' }}>
//                       <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>
//                         Successful Transfers ({batchResults.success.length})
//                       </summary>
//                       <div style={{ 
//                         maxHeight: '200px', 
//                         overflowY: 'auto', 
//                         border: '1px solid #ddd', 
//                         borderRadius: '4px',
//                         padding: '0.5rem',
//                         marginTop: '0.5rem'
//                       }}>
//                         <table style={{ width: '100%', fontSize: '0.9em' }}>
//                           <thead>
//                             <tr style={{ borderBottom: '1px solid #ddd' }}>
//                               <th style={{ padding: '0.5rem', textAlign: 'left' }}>Address</th>
//                               <th style={{ padding: '0.5rem', textAlign: 'right' }}>Amount</th>
//                               <th style={{ padding: '0.5rem', textAlign: 'left' }}>Transaction</th>
//                             </tr>
//                           </thead>
//                           <tbody>
//                             {batchResults.success.map((result, idx) => (
//                               <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
//                                 <td style={{ padding: '0.5rem' }}>
//                                   {result.address.slice(0, 8)}...{result.address.slice(-6)}
//                                 </td>
//                                 <td style={{ padding: '0.5rem', textAlign: 'right' }}>
//                                   {result.amount} EDU
//                                 </td>
//                                 <td style={{ padding: '0.5rem' }}>
//                                   <a 
//                                     href={getEtherscanUrl(result.txHash, 'tx')}
//                                     target="_blank"
//                                     rel="noopener noreferrer"
//                                     style={{ color: '#1976d2', textDecoration: 'none' }}
//                                   >
//                                     View on Etherscan
//                                   </a>
//                                 </td>
//                               </tr>
//                             ))}
//                           </tbody>
//                         </table>
//                       </div>
//                     </details>
//                   )}
//                 </div>
//               )}
//               </div>
//             )}
//           </div>
//         )}

//         {/* Pricing Section */}
//         {activeSection === 'pricing' && (
//           <div className="admin-section">
//             <h3>Issuance Pricing</h3>
//             <div className="current-price-card">
//               <span className="label">Current Price:</span>
//               <span className="value">{parseFloat(currentPrice).toFixed(2)} EDU</span>
//             </div>

//             <form onSubmit={handleSetPrice} className="admin-form">
//               <div className="form-group">
//                 <label htmlFor="newPrice">New Issuance Price (EDU)</label>
//                 <input
//                   type="number"
//                   id="newPrice"
//                   value={newPrice}
//                   onChange={(e) => setNewPrice(e.target.value)}
//                   placeholder="Enter new price"
//                   step="0.01"
//                   min="0"
//                   disabled={loading}
//                 />
//                 <small className="form-hint">
//                   This is the amount of EDU tokens required to issue a diploma
//                 </small>
//               </div>

//               <button 
//                 type="submit" 
//                 className="btn btn-primary"
//                 disabled={loading || !newPrice}
//               >
//                 {loading ? (
//                   <>
//                     <span className="spinner"></span>
//                     Updating...
//                   </>
//                 ) : (
//                   'Update Price'
//                 )}
//               </button>
//             </form>
//           </div>
//         )}

//         {/* Issuer Management Section */}
//         {activeSection === 'issuers' && (
//           <div className="admin-section">
//             <h3>Manage Issuers</h3>
//             <p className="section-info">
//               Grant or revoke ISSUER_ROLE to authorize institutions to issue diplomas
//             </p>

//             {/* Issuers List Table */}
//             <div className="issuers-list-section" style={{ marginBottom: '2rem' }}>
//               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
//                 <h4>Current Issuers</h4>
//                 <div style={{ display: 'flex', gap: '0.5rem' }}>
//                   <button
//                     className="btn btn-secondary"
//                     onClick={() => {
//                       console.log('[AdminPanel] Manual refresh triggered');
//                       fetchedIssuersRef.current = false; // Reset to allow re-fetch
//                       setIssuersError(''); // Clear any previous errors
//                       fetchAllIssuers(true);
//                     }}
//                     disabled={issuersLoading || isFetchingIssuersRef.current}
//                     title="Refresh issuer list from blockchain events"
//                   >
//                     {issuersLoading ? (
//                       <>
//                         <span className="spinner"></span>
//                         Loading...
//                       </>
//                     ) : (
//                       '🔄 Refresh'
//                     )}
//                   </button>
//                 </div>
//               </div>

//               {/* Loading State */}
//               {issuersLoading && (
//                 <div className="loading-state">
//                   <span className="spinner"></span>
//                   <p>Loading issuers...</p>
//                 </div>
//               )}

//               {/* Error State */}
//               {issuersError && !issuersLoading && (
//                 <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
//                   <h4 style={{ marginTop: 0, marginBottom: '0.5rem' }}>Error Loading Issuers</h4>
//                   <p style={{ whiteSpace: 'pre-wrap', marginBottom: '1rem' }}>{issuersError}</p>
//                   <button 
//                     className="btn btn-secondary" 
//                     onClick={() => {
//                       console.log('[AdminPanel] Retry button clicked');
//                       fetchedIssuersRef.current = false; // Reset to allow re-fetch
//                       setIssuersError(''); // Clear error before retry
//                       fetchAllIssuers(true);
//                     }}
//                     disabled={issuersLoading || isFetchingIssuersRef.current}
//                   >
//                     {issuersLoading ? (
//                       <>
//                         <span className="spinner"></span>
//                         Retrying...
//                       </>
//                     ) : (
//                       'Retry'
//                     )}
//                   </button>
//                 </div>
//               )}

//               {/* Issuers Table */}
//               {!issuersLoading && !issuersError && issuers.length > 0 && (
//                 <div className="issuers-table-container">
//                   <table className="issuers-table">
//                     <thead>
//                       <tr>
//                         <th>Wallet Address</th>
//                         <th>Status</th>
//                         <th>Date Added</th>
//                         <th>Diplomas Issued</th>
//                         <th>Actions</th>
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {issuers.map((issuer) => (
//                         <tr key={issuer.address} className={!issuer.isActive ? 'inactive' : ''}>
//                           <td>
//                             <div className="address-cell">
//                               <span className="address-text">
//                                 {issuer.address.slice(0, 10)}...{issuer.address.slice(-8)}
//                               </span>
//                               <button
//                                 className="btn-copy"
//                                 onClick={() => {
//                                   navigator.clipboard.writeText(issuer.address);
//                                   setSuccess('Address copied to clipboard');
//                                   setTimeout(() => setSuccess(''), 2000);
//                                 }}
//                                 title="Copy address"
//                               >
//                                 📋
//                               </button>
//                             </div>
//                           </td>
//                           <td>
//                             <span className={`status-badge ${issuer.isActive ? 'status-active' : 'status-inactive'}`}>
//                               {issuer.isActive ? 'Active' : 'Inactive'}
//                             </span>
//                           </td>
//                           <td>
//                             {issuer.dateAdded === 'Contract Deployment' ? (
//                               <span title="Issuer role granted during contract deployment">
//                                 {issuer.dateAdded}
//                                 {issuer.isDeployer && ' (Deployer)'}
//                               </span>
//                             ) : (
//                               new Date(issuer.dateAdded).toLocaleDateString()
//                             )}
//                           </td>
//                           <td className="text-center">
//                             {issuer.diplomasIssued}
//                           </td>
//                           <td>
//                             <div className="action-buttons">
//                               {issuer.isActive && (
//                                 <button
//                                   className="btn btn-danger btn-sm"
//                                   onClick={() => handleRemoveIssuerFromTable(issuer.address)}
//                                   disabled={loading}
//                                   title="Remove issuer role"
//                                 >
//                                   Remove
//                                 </button>
//                               )}
//                               {issuer.diplomasIssued > 0 && (
//                                 <button
//                                   className="btn btn-secondary btn-sm"
//                                   onClick={() => handleViewIssuerDiplomas(issuer.address)}
//                                   title="View diplomas issued by this issuer"
//                                 >
//                                   View Diplomas
//                                 </button>
//                               )}
//                             </div>
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               )}

//               {/* Empty State */}
//               {!issuersLoading && !issuersError && issuers.length === 0 && (
//                 <div className="empty-state">
//                   <h4>No Issuers Found</h4>
//                   <p>There are currently no issuers in the system. To add an issuer:</p>
//                   <ol style={{ textAlign: 'left', maxWidth: '600px', margin: '1rem auto' }}>
//                     <li>Enter a wallet address in the form below</li>
//                     <li>Click "Add Issuer" to grant ISSUER_ROLE</li>
//                     <li>Wait for the transaction to be confirmed</li>
//                     <li>Click "Refresh" to see the updated list</li>
//                   </ol>
//                   <p style={{ marginTop: '1rem', fontSize: '0.9em', color: '#666' }}>
//                     <strong>Note:</strong> Issuers are identified by checking blockchain events (RoleGranted events) and accounts that have issued diplomas. 
//                     If you just added an issuer, wait a few seconds and click Refresh.
//                   </p>
//                 </div>
//               )}

//             </div>

//             <h4 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Add or Remove Issuer</h4>
//             <form onSubmit={handleAddIssuer} className="admin-form">
//               <div className="form-group">
//                 <label htmlFor="issuerAddress">Issuer Wallet Address</label>
//                 <input
//                   type="text"
//                   id="issuerAddress"
//                   value={issuerAddress}
//                   onChange={(e) => setIssuerAddress(e.target.value)}
//                   placeholder="0x..."
//                   disabled={addingIssuer || removingIssuer}
//                 />
//               </div>

//               <div className="button-group">
//                 <button 
//                   type="submit" 
//                   className="btn btn-primary"
//                   disabled={addingIssuer || removingIssuer || !issuerAddress}
//                 >
//                   {addingIssuer ? (
//                     <>
//                       <span className="spinner"></span>
//                       Adding...
//                     </>
//                   ) : (
//                     'Add Issuer'
//                   )}
//                 </button>

//                 <button 
//                   type="button"
//                   onClick={handleRemoveIssuer}
//                   className="btn btn-danger"
//                   disabled={addingIssuer || removingIssuer || !issuerAddress}
//                 >
//                   {removingIssuer ? (
//                     <>
//                       <span className="spinner"></span>
//                       Removing...
//                     </>
//                   ) : (
//                     'Remove Issuer'
//                   )}
//                 </button>
//               </div>
//             </form>
//           </div>
//         )}

//         {/* Revoke Diploma Section */}
//         {activeSection === 'revoke' && (
//           <div className="admin-section">
//             <h3>Revoke Diploma</h3>
//             <p className="section-info warning-text">
//               ⚠️ Warning: Revoking a diploma marks it as invalid. This action cannot be undone.
//             </p>

//             <form onSubmit={handleRevokeDiploma} className="admin-form">
//               <div className="form-group">
//                 <label htmlFor="revokeTokenId">Diploma Token ID</label>
//                 <input
//                   type="number"
//                   id="revokeTokenId"
//                   value={revokeTokenId}
//                   onChange={(e) => setRevokeTokenId(e.target.value)}
//                   placeholder="Enter token ID"
//                   min="1"
//                   disabled={loading}
//                 />
//                 <small className="form-hint">
//                   The diploma will still exist as an NFT but will show as "Invalid" when verified
//                 </small>
//               </div>

//               <button 
//                 type="submit" 
//                 className="btn btn-danger"
//                 disabled={loading || !revokeTokenId}
//               >
//                 {loading ? (
//                   <>
//                     <span className="spinner"></span>
//                     Revoking...
//                   </>
//                 ) : (
//                   'Revoke Diploma'
//                 )}
//               </button>
//             </form>
//           </div>
//         )}

//         {/* Manage Diplomas Section */}
//         {activeSection === 'diplomas' && (
//           <div className="admin-section diplomas-management">
//             <h3>Manage All Diplomas</h3>
//             <p className="section-info">
//               Search, filter, and export all diplomas in the system
//             </p>

//             {/* Loading State */}
//             {diplomasLoading && (
//               <div className="diplomas-loading">
//                 <div className="loading-progress">
//                   <div className="progress-bar">
//                     <div 
//                       className="progress-fill" 
//                       style={{ width: `${diplomasProgress}%` }}
//                     />
//                   </div>
//                   <p>Loading diplomas... {diplomasProgress}%</p>
//                 </div>
//               </div>
//             )}

//             {/* Error State */}
//             {diplomasError && !diplomasLoading && (
//               <div className="alert alert-error">
//                 <p>{diplomasError}</p>
//                 <button 
//                   className="btn btn-secondary" 
//                   onClick={() => {
//                     fetchedSectionRef.current = null;
//                     fetchAllDiplomas();
//                   }}
//                   disabled={diplomasLoading || isFetchingRef.current}
//                 >
//                   Retry
//                 </button>
//               </div>
//             )}

//             {/* Search and Filter UI */}
//             {!diplomasLoading && allDiplomas.length > 0 && (
//               <>
//                 {/* Search Bar */}
//                 <div className="search-bar-container">
//                   <div className="search-bar">
//                     <input
//                       type="text"
//                       className="search-input"
//                       placeholder="Search by student name, diploma ID, course, or institution..."
//                       value={searchDebounce}
//                       onChange={handleSearchChange}
//                     />
//                     {searchDebounce && (
//                       <button 
//                         className="search-clear-btn"
//                         onClick={handleClearSearch}
//                         title="Clear search"
//                       >
//                         ✕
//                       </button>
//                     )}
//                   </div>
                  
//                   <div className="search-actions">
//                     <button
//                       className={`btn btn-secondary ${showFilters ? 'active' : ''}`}
//                       onClick={() => setShowFilters(!showFilters)}
//                     >
//                       {showFilters ? 'Hide Filters' : 'Show Filters'}
//                       {activeFilterCount > 0 && ` (${activeFilterCount})`}
//                     </button>
//                     <button
//                       className="btn btn-primary"
//                       onClick={handleExportCSV}
//                       disabled={filteredDiplomas.length === 0}
//                     >
//                       Export CSV ({filteredDiplomas.length})
//                     </button>
//                     <button
//                       className="btn btn-secondary"
//                       onClick={() => {
//                         fetchedSectionRef.current = null;
//                         fetchAllDiplomas();
//                       }}
//                       title="Refresh data"
//                       disabled={diplomasLoading || isFetchingRef.current}
//                     >
//                       Refresh
//                     </button>
//                   </div>
//                 </div>

//                 {/* Filter Panel */}
//                 {showFilters && (
//                   <div className="filter-panel">
//                     <div className="filter-row">
//                       <div className="filter-group">
//                         <label>Issue Date From:</label>
//                         <input
//                           type="date"
//                           value={filters.startDate || ''}
//                           onChange={(e) => handleFilterChange('startDate', e.target.value)}
//                         />
//                       </div>

//                       <div className="filter-group">
//                         <label>Issue Date To:</label>
//                         <input
//                           type="date"
//                           value={filters.endDate || ''}
//                           onChange={(e) => handleFilterChange('endDate', e.target.value)}
//                         />
//                       </div>

//                       <div className="filter-group">
//                         <label>Validity Status:</label>
//                         <select
//                           value={filters.validityFilter}
//                           onChange={(e) => handleFilterChange('validityFilter', e.target.value)}
//                         >
//                           <option value="all">All</option>
//                           <option value="valid">Valid Only</option>
//                           <option value="revoked">Revoked Only</option>
//                         </select>
//                       </div>
//                     </div>

//                     <div className="filter-row">
//                       <div className="filter-group">
//                         <label>Institution:</label>
//                         <select
//                           multiple
//                           value={filters.institutions}
//                           onChange={(e) => {
//                             const selected = Array.from(e.target.selectedOptions, option => option.value);
//                             handleFilterChange('institutions', selected);
//                           }}
//                           size={Math.min(5, uniqueInstitutions.length || 1)}
//                         >
//                           {uniqueInstitutions.map(inst => (
//                             <option key={inst} value={inst}>{inst}</option>
//                           ))}
//                         </select>
//                       </div>

//                       <div className="filter-group">
//                         <label>Course:</label>
//                         <select
//                           multiple
//                           value={filters.courses}
//                           onChange={(e) => {
//                             const selected = Array.from(e.target.selectedOptions, option => option.value);
//                             handleFilterChange('courses', selected);
//                           }}
//                           size={Math.min(5, uniqueCourses.length || 1)}
//                         >
//                           {uniqueCourses.map(course => (
//                             <option key={course} value={course}>{course}</option>
//                           ))}
//                         </select>
//                       </div>

//                       <div className="filter-group">
//                         <label>Issuer Address:</label>
//                         {filters.issuerAddress ? (
//                           <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
//                             <input
//                               type="text"
//                               value={filters.issuerAddress}
//                               readOnly
//                               style={{ flex: 1, padding: '6px', backgroundColor: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px' }}
//                             />
//                             <button
//                               type="button"
//                               className="btn btn-sm btn-secondary"
//                               onClick={() => handleFilterChange('issuerAddress', null)}
//                               title="Clear issuer filter"
//                             >
//                               Clear
//                             </button>
//                           </div>
//                         ) : (
//                           <input
//                             type="text"
//                             placeholder="Filter by issuer address..."
//                             value=""
//                             readOnly
//                             style={{ padding: '6px', backgroundColor: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px', color: '#999' }}
//                           />
//                         )}
//                       </div>
//                     </div>

//                     <div className="filter-row">
//                       <div className="filter-group">
//                         <label>Sort By:</label>
//                         <select
//                           value={filters.sortBy}
//                           onChange={(e) => handleFilterChange('sortBy', e.target.value)}
//                         >
//                           <option value="date">Issue Date</option>
//                           <option value="name">Student Name</option>
//                           <option value="course">Course</option>
//                           <option value="institution">Institution</option>
//                           <option value="tokenId">Token ID</option>
//                         </select>
//                         <button
//                           className="sort-direction-btn"
//                           onClick={() => handleFilterChange('sortDirection', filters.sortDirection === 'asc' ? 'desc' : 'asc')}
//                           title={filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'}
//                         >
//                           {filters.sortDirection === 'asc' ? '↑' : '↓'}
//                         </button>
//                       </div>
//                     </div>

//                     <div className="filter-actions">
//                       <button
//                         className="btn btn-secondary"
//                         onClick={handleClearFilters}
//                       >
//                         Clear All Filters
//                       </button>
//                     </div>
//                   </div>
//                 )}

//                 {/* Active Filters Display */}
//                 {activeFilterCount > 0 && (
//                   <div className="active-filters">
//                     <span className="active-filters-label">Active Filters:</span>
//                     <div className="filter-chips">
//                       {filters.searchQuery && (
//                         <div className="filter-chip">
//                           Search: "{filters.searchQuery}"
//                           <button onClick={() => handleRemoveFilter('searchQuery')}>✕</button>
//                         </div>
//                       )}
//                       {filters.startDate && (
//                         <div className="filter-chip">
//                           From: {filters.startDate}
//                           <button onClick={() => handleRemoveFilter('startDate')}>✕</button>
//                         </div>
//                       )}
//                       {filters.endDate && (
//                         <div className="filter-chip">
//                           To: {filters.endDate}
//                           <button onClick={() => handleRemoveFilter('endDate')}>✕</button>
//                         </div>
//                       )}
//                       {filters.validityFilter !== 'all' && (
//                         <div className="filter-chip">
//                           Status: {filters.validityFilter}
//                           <button onClick={() => handleRemoveFilter('validityFilter')}>✕</button>
//                         </div>
//                       )}
//                       {filters.institutions.map(inst => (
//                         <div key={inst} className="filter-chip">
//                           Institution: {inst}
//                           <button onClick={() => handleRemoveFilter('institutions', inst)}>✕</button>
//                         </div>
//                       ))}
//                       {filters.courses.map(course => (
//                         <div key={course} className="filter-chip">
//                           Course: {course}
//                           <button onClick={() => handleRemoveFilter('courses', course)}>✕</button>
//                         </div>
//                       ))}
//                       {filters.issuerAddress && (
//                         <div className="filter-chip">
//                           Issuer: {filters.issuerAddress.slice(0, 10)}...{filters.issuerAddress.slice(-8)}
//                           <button onClick={() => handleRemoveFilter('issuerAddress')}>✕</button>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 )}

//                 {/* Results Count */}
//                 <div className="results-info">
//                   <p>
//                     Showing {filteredDiplomas.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, filteredDiplomas.length)} of {filteredDiplomas.length} diplomas
//                     {allDiplomas.length !== filteredDiplomas.length && ` (filtered from ${allDiplomas.length} total)`}
//                   </p>
//                   <div className="items-per-page">
//                     <label>Per page:</label>
//                     <select
//                       value={itemsPerPage}
//                       onChange={(e) => {
//                         setItemsPerPage(Number(e.target.value));
//                         setCurrentPage(1);
//                       }}
//                     >
//                       <option value={10}>10</option>
//                       <option value={25}>25</option>
//                       <option value={50}>50</option>
//                       <option value={100}>100</option>
//                     </select>
//                   </div>
//                 </div>

//                 {/* Diplomas Grid */}
//                 {filteredDiplomas.length === 0 ? (
//                   <div className="empty-state">
//                     <h3>No Diplomas Found</h3>
//                     <p>No diplomas match your current filters. Try adjusting your search criteria.</p>
//                   </div>
//                 ) : (
//                   <>
//                     <div className="diplomas-grid">
//                       {paginatedDiplomas.map((diploma) => (
//                         <div key={diploma.tokenId} className={`diploma-card ${!diploma.isValid ? 'revoked' : ''}`}>
//                           {!diploma.isValid && (
//                             <div className="revoked-badge">REVOKED</div>
//                           )}
                          
//                           <div className="diploma-header">
//                             <h4>Diploma #{diploma.tokenId}</h4>
//                             {diploma.isValid && <span className="valid-badge">Valid</span>}
//                           </div>

//                           {diploma.metadata ? (
//                             <div className="diploma-content">
//                               {diploma.metadata.image && (
//                                 <div className="diploma-image-small">
//                                   <img 
//                                     src={getIpfsUrl(diploma.metadata.image)} 
//                                     alt="Diploma"
//                                     onError={(e) => {
//                                       e.target.style.display = 'none';
//                                     }}
//                                   />
//                                 </div>
//                               )}

//                               <div className="diploma-details">
//                                 <div className="detail-item">
//                                   <span className="detail-label">Student:</span>
//                                   <span className="detail-value">{diploma.metadata.studentName}</span>
//                                 </div>
//                                 <div className="detail-item">
//                                   <span className="detail-label">Course:</span>
//                                   <span className="detail-value">{diploma.metadata.courseName}</span>
//                                 </div>
//                                 <div className="detail-item">
//                                   <span className="detail-label">Institution:</span>
//                                   <span className="detail-value">{diploma.metadata.institution}</span>
//                                 </div>
//                                 <div className="detail-item">
//                                   <span className="detail-label">Issue Date:</span>
//                                   <span className="detail-value">{diploma.metadata.issueDate}</span>
//                                 </div>
//                                 <div className="detail-item">
//                                   <span className="detail-label">Diploma ID:</span>
//                                   <span className="detail-value">{diploma.metadata.diplomaId}</span>
//                                 </div>
//                                 <div className="detail-item">
//                                   <span className="detail-label">Owner:</span>
//                                   <span className="detail-value address-short">
//                                     {diploma.owner ? `${diploma.owner.slice(0, 6)}...${diploma.owner.slice(-4)}` : 'Unknown'}
//                                   </span>
//                                 </div>
//                               </div>
//                             </div>
//                           ) : (
//                             <div className="diploma-content">
//                               <p className="no-metadata">Metadata not available</p>
//                             </div>
//                           )}

//                           <div className="diploma-footer">
//                             <a 
//                               href={getEtherscanTokenUrl(DiplomaManagerArtifact.address, diploma.tokenId)}
//                               target="_blank"
//                               rel="noopener noreferrer"
//                               className="btn btn-secondary btn-sm"
//                             >
//                               View on Etherscan
//                             </a>
//                           </div>
//                         </div>
//                       ))}
//                     </div>

//                     {/* Pagination */}
//                     {totalPages > 1 && (
//                       <div className="pagination">
//                         <button
//                           className="btn btn-secondary"
//                           onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
//                           disabled={currentPage === 1}
//                         >
//                           Previous
//                         </button>
                        
//                         <div className="pagination-info">
//                           Page {currentPage} of {totalPages}
//                         </div>
                        
//                         <button
//                           className="btn btn-secondary"
//                           onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
//                           disabled={currentPage === totalPages}
//                         >
//                           Next
//                         </button>
//                       </div>
//                     )}
//                   </>
//                 )}
//               </>
//             )}

//             {/* Empty State - No diplomas issued yet */}
//             {!diplomasLoading && !diplomasError && allDiplomas.length === 0 && (
//               <div className="empty-state">
//                 <h3>No Diplomas Issued Yet</h3>
//                 <p>There are no diplomas in the system yet. Start by issuing your first diploma!</p>
//               </div>
//             )}
//           </div>
//         )}

//         {/* Messages */}
//         {error && (
//           <div className="alert alert-error">
//             <p>{error}</p>
//           </div>
//         )}

//         {success && (
//           <div className="alert alert-success">
//             <p>{success}</p>
//             {txHash && (
//               <a 
//                 href={getEtherscanUrl(txHash, 'tx')}
//                 target="_blank"
//                 rel="noopener noreferrer"
//                 className="tx-link"
//               >
//                 View Transaction
//               </a>
//             )}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default AdminPanel;

