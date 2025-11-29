import Web3 from 'web3';

/**
 * Parse CSV file containing diploma batch data
 * Expected columns: recipientAddress, studentName, courseName, institution, diplomaId, issueDate
 * 
 * @param {File} file - The CSV file to parse
 * @returns {Promise<{data: Array, errors: Array}>} - Parsed data and validation errors
 */
export const parseCSV = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const result = parseCSVText(text);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
};

/**
 * Parse CSV text content
 * @param {string} text - CSV text content
 * @returns {{data: Array, errors: Array}} - Parsed data and validation errors
 */
export const parseCSVText = (text) => {
  const lines = text.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    return {
      data: [],
      errors: ['CSV file must contain at least a header row and one data row']
    };
  }
  
  // Parse header
  const headers = parseCSVLine(lines[0]);
  const expectedHeaders = ['recipientAddress', 'studentName', 'courseName', 'institution', 'diplomaId', 'issueDate', 'graduationYear', 'majorCode', 'studentId'];
  
  // Validate headers (case-insensitive)
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase());
  const missingHeaders = expectedHeaders.filter(
    expected => !normalizedHeaders.includes(expected.toLowerCase())
  );
  
  if (missingHeaders.length > 0) {
    return {
      data: [],
      errors: [`Missing required columns: ${missingHeaders.join(', ')}`]
    };
  }
  
  // Create header index map
  const headerMap = {};
  normalizedHeaders.forEach((header, index) => {
    const matchedHeader = expectedHeaders.find(
      expected => expected.toLowerCase() === header
    );
    if (matchedHeader) {
      headerMap[matchedHeader] = index;
    }
  });
  
  // Parse data rows
  const data = [];
  const errors = [];
  
  for (let i = 1; i < lines.length; i++) {
    const rowNumber = i + 1;
    const line = lines[i].trim();
    
    if (!line) continue; // Skip empty lines
    
    const values = parseCSVLine(line);
    
    if (values.length < expectedHeaders.length) {
      errors.push(`Row ${rowNumber}: Insufficient columns (expected ${expectedHeaders.length}, got ${values.length})`);
      continue;
    }
    
    let issueDate = values[headerMap['issueDate']]?.trim() || '';
    
    // Normalize date if it is M/D/YYYY or M/D/YY (Excel format)
    const excelDateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/;
    const match = issueDate.match(excelDateRegex);
    if (match) {
      const month = match[1].padStart(2, '0');
      const day = match[2].padStart(2, '0');
      let year = match[3];
      if (year.length === 2) {
        year = '20' + year; // Assume 20xx
      }
      issueDate = `${year}-${month}-${day}`;
    }

    const rowData = {
      recipientAddress: values[headerMap['recipientAddress']]?.trim() || '',
      studentName: values[headerMap['studentName']]?.trim() || '',
      courseName: values[headerMap['courseName']]?.trim() || '',
      institution: values[headerMap['institution']]?.trim() || '',
      diplomaId: values[headerMap['diplomaId']]?.trim() || '',
      issueDate,
      graduationYear: values[headerMap['graduationYear']]?.trim() || '',
      majorCode: values[headerMap['majorCode']]?.trim() || '',
      studentId: values[headerMap['studentId']]?.trim() || '',
      rowNumber
    };
    
    // Validate row
    const rowErrors = validateDiplomaRow(rowData);
    if (rowErrors.length > 0) {
      errors.push(...rowErrors.map(err => `Row ${rowNumber}: ${err}`));
      continue;
    }
    
    data.push(rowData);
  }
  
  return { data, errors };
};

/**
 * Parse a single CSV line, handling quoted values
 * @param {string} line - CSV line
 * @returns {Array<string>} - Array of values
 */
const parseCSVLine = (line) => {
  const values = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of value
      values.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  // Add last value
  values.push(current);
  
  return values;
};

/**
 * Validate a single diploma row
 * @param {Object} row - Diploma row data
 * @returns {Array<string>} - Array of validation errors
 */
const validateDiplomaRow = (row) => {
  const errors = [];
  const web3 = new Web3();
  
  // Validate recipient address
  if (!row.recipientAddress) {
    errors.push('Missing recipient address');
  } else if (!web3.utils.isAddress(row.recipientAddress)) {
    errors.push(`Invalid recipient address: ${row.recipientAddress}`);
  }
  
  // Validate required fields
  if (!row.studentName) {
    errors.push('Missing student name');
  }
  
  if (!row.courseName) {
    errors.push('Missing course name');
  }
  
  if (!row.institution) {
    errors.push('Missing institution name');
  }
  
  if (!row.diplomaId) {
    errors.push('Missing diploma ID');
  }
  
  if (!row.issueDate) {
    errors.push('Missing issue date');
  } else {
    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(row.issueDate)) {
      errors.push(`Invalid date format: ${row.issueDate} (expected YYYY-MM-DD)`);
    } else {
      const date = new Date(row.issueDate);
      if (isNaN(date.getTime())) {
        errors.push(`Invalid date: ${row.issueDate}`);
      }
    }
  }
  
  // Validate graduation year
  if (!row.graduationYear) {
    errors.push('Missing graduation year');
  } else {
    const year = parseInt(row.graduationYear);
    if (isNaN(year) || year < 2000 || year > 9999) {
      errors.push(`Invalid graduation year: ${row.graduationYear} (must be 2000-9999)`);
    }
  }
  
  // Validate major code
  if (!row.majorCode && row.majorCode !== '0') {
    errors.push('Missing major code');
  } else {
    const code = parseInt(row.majorCode);
    if (isNaN(code) || code < 0 || code > 99) {
      errors.push(`Invalid major code: ${row.majorCode} (must be 0-99)`);
    }
  }
  
  // Validate student ID
  if (!row.studentId && row.studentId !== '0') {
    errors.push('Missing student ID');
  } else {
    const id = parseInt(row.studentId);
    if (isNaN(id) || id < 0 || id > 9999) {
      errors.push(`Invalid student ID: ${row.studentId} (must be 0-9999)`);
    }
  }
  
  return errors;
};

/**
 * Generate a sample CSV template
 * @returns {string} - CSV template content
 */
export const generateCSVTemplate = () => {
  const headers = ['recipientAddress', 'studentName', 'courseName', 'institution', 'diplomaId', 'issueDate', 'graduationYear', 'majorCode', 'studentId'];
  const sampleRow1 = [
    '0x1234567890123456789012345678901234567890',
    'John Doe',
    'Bachelor of Computer Science',
    'University of Technology',
    'CERT-2025-001',
    '2025-06-15',
    '2025',
    '14',
    '59'
  ];
  const sampleRow2 = [
    '0x0987654321098765432109876543210987654321',
    'Jane Smith',
    'Master of Business Administration',
    'Business School International',
    'CERT-2025-002',
    '2025-06-15',
    '2025',
    '15',
    '60'
  ];
  
  return [
    headers.join(','),
    sampleRow1.map(v => `"${v}"`).join(','),
    sampleRow2.map(v => `"${v}"`).join(',')
  ].join('\n');
};

/**
 * Download CSV template
 */
export const downloadCSVTemplate = () => {
  const content = generateCSVTemplate();
  const blob = new Blob([content], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'diploma-batch-template.csv';
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * Validate complete batch data
 * @param {Array} data - Array of diploma data objects
 * @returns {{isValid: boolean, errors: Array}} - Validation result
 */
export const validateBatchData = (data) => {
  const errors = [];
  
  if (!Array.isArray(data)) {
    return { isValid: false, errors: ['Data must be an array'] };
  }
  
  if (data.length === 0) {
    return { isValid: false, errors: ['Batch data cannot be empty'] };
  }
  
  // Check for duplicate addresses in the same batch
  const addresses = data.map(d => d.recipientAddress?.toLowerCase());
  const duplicates = addresses.filter((addr, index) => addresses.indexOf(addr) !== index);
  
  if (duplicates.length > 0) {
    // Note: duplicates are actually allowed, but we'll warn
    console.warn('Warning: Duplicate recipient addresses found:', [...new Set(duplicates)]);
  }
  
  // Validate each row
  data.forEach((row, index) => {
    const rowErrors = validateDiplomaRow(row);
    if (rowErrors.length > 0) {
      errors.push(`Entry ${index + 1}: ${rowErrors.join(', ')}`);
    }
  });
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Parse CSV file containing token distribution data
 * Expected columns: studentAddress, tokenAmount (optional)
 * 
 * @param {File} file - The CSV file to parse
 * @returns {Promise<{data: Array, errors: Array}>} - Parsed data and validation errors
 */
export const parseTokenDistributionCSV = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const result = parseTokenDistributionCSVText(text);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
};

/**
 * Parse CSV text content for token distribution
 * @param {string} text - CSV text content
 * @returns {{data: Array, errors: Array}} - Parsed data and validation errors
 */
export const parseTokenDistributionCSVText = (text) => {
  const lines = text.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    return {
      data: [],
      errors: ['CSV file must contain at least a header row and one data row']
    };
  }
  
  // Parse header
  const headers = parseCSVLine(lines[0]);
  const requiredHeaders = ['studentAddress'];
  const optionalHeaders = ['tokenAmount'];
  
  // Validate headers (case-insensitive)
  const normalizedHeaders = headers.map(h => h.trim().toLowerCase());
  const allValidHeaders = [...requiredHeaders, ...optionalHeaders];
  
  const missingRequiredHeaders = requiredHeaders.filter(
    expected => !normalizedHeaders.includes(expected.toLowerCase())
  );
  
  if (missingRequiredHeaders.length > 0) {
    return {
      data: [],
      errors: [`Missing required columns: ${missingRequiredHeaders.join(', ')}`]
    };
  }
  
  // Create header index map
  const headerMap = {};
  normalizedHeaders.forEach((header, index) => {
    const matchedHeader = allValidHeaders.find(
      expected => expected.toLowerCase() === header
    );
    if (matchedHeader) {
      headerMap[matchedHeader] = index;
    }
  });
  
  // Parse data rows
  const data = [];
  const errors = [];
  
  for (let i = 1; i < lines.length; i++) {
    const rowNumber = i + 1;
    const line = lines[i].trim();
    
    if (!line) continue; // Skip empty lines
    
    const values = parseCSVLine(line);
    
    if (values.length < 1) {
      errors.push(`Row ${rowNumber}: Insufficient columns (expected at least 1, got ${values.length})`);
      continue;
    }
    
    const rowData = {
      studentAddress: values[headerMap['studentAddress']]?.trim() || '',
      tokenAmount: values[headerMap['tokenAmount']]?.trim() || '',
      rowNumber
    };
    
    // Validate row
    const rowErrors = validateTokenDistributionRow(rowData);
    if (rowErrors.length > 0) {
      errors.push(...rowErrors.map(err => `Row ${rowNumber}: ${err}`));
      continue;
    }
    
    data.push(rowData);
  }
  
  return { data, errors };
};

/**
 * Validate a single token distribution row
 * @param {Object} row - Token distribution row data
 * @returns {Array<string>} - Array of validation errors
 */
const validateTokenDistributionRow = (row) => {
  const errors = [];
  const web3 = new Web3();
  
  // Validate student address
  if (!row.studentAddress) {
    errors.push('Missing student address');
  } else if (!web3.utils.isAddress(row.studentAddress)) {
    errors.push(`Invalid student address: ${row.studentAddress}`);
  }
  
  // Validate token amount if provided
  if (row.tokenAmount) {
    const amount = parseFloat(row.tokenAmount);
    if (isNaN(amount) || amount <= 0) {
      errors.push(`Invalid token amount: ${row.tokenAmount} (must be a positive number)`);
    }
  }
  
  return errors;
};

/**
 * Generate a sample CSV template for token distribution
 * @returns {string} - CSV template content
 */
export const generateTokenDistributionCSVTemplate = () => {
  const headers = ['studentAddress', 'tokenAmount'];
  const sampleRow1 = [
    '0x1234567890123456789012345678901234567890',
    '100'
  ];
  const sampleRow2 = [
    '0x0987654321098765432109876543210987654321',
    '150'
  ];
  const sampleRow3 = [
    '0x1111111111111111111111111111111111111111',
    '200'
  ];
  
  return [
    headers.join(','),
    sampleRow1.map(v => `"${v}"`).join(','),
    sampleRow2.map(v => `"${v}"`).join(','),
    sampleRow3.map(v => `"${v}"`).join(',')
  ].join('\n');
};

/**
 * Download CSV template for token distribution
 */
export const downloadTokenDistributionCSVTemplate = () => {
  const content = generateTokenDistributionCSVTemplate();
  const blob = new Blob([content], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'token-distribution-template.csv';
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * Validate complete token distribution batch data
 * @param {Array} data - Array of token distribution data objects
 * @param {string} defaultAmount - Default token amount to use if not specified in CSV
 * @returns {{isValid: boolean, errors: Array, totalAmount: string}} - Validation result
 */
export const validateTokenDistributionBatch = (data, defaultAmount = null) => {
  const errors = [];
  
  if (!Array.isArray(data)) {
    return { isValid: false, errors: ['Data must be an array'], totalAmount: '0' };
  }
  
  if (data.length === 0) {
    return { isValid: false, errors: ['Batch data cannot be empty'], totalAmount: '0' };
  }
  
  // Check for duplicate addresses in the same batch
  const addresses = data.map(d => d.studentAddress?.toLowerCase());
  const duplicates = addresses.filter((addr, index) => addresses.indexOf(addr) !== index);
  
  if (duplicates.length > 0) {
    const uniqueDuplicates = [...new Set(duplicates)];
    errors.push(`Warning: Duplicate student addresses found: ${uniqueDuplicates.join(', ')}`);
  }
  
  // Calculate total amount and validate
  let totalAmount = 0;
  
  data.forEach((row, index) => {
    const rowErrors = validateTokenDistributionRow(row);
    if (rowErrors.length > 0) {
      errors.push(`Entry ${index + 1}: ${rowErrors.join(', ')}`);
      return;
    }
    
    // Use amount from CSV or default amount
    const amountStr = row.tokenAmount || defaultAmount;
    if (!amountStr) {
      errors.push(`Entry ${index + 1}: No token amount specified and no default amount provided`);
      return;
    }
    
    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) {
      errors.push(`Entry ${index + 1}: Invalid token amount: ${amountStr}`);
      return;
    }
    
    totalAmount += amount;
  });
  
  return {
    isValid: errors.length === 0,
    errors,
    totalAmount: totalAmount.toFixed(2)
  };
};

