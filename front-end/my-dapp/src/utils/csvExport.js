/**
 * CSV Export Utility
 * Functions to export diploma data to CSV format
 */

/**
 * Escape CSV field value
 * @param {string} value - Value to escape
 * @returns {string} - Escaped value
 */
const escapeCSVField = (value) => {
  if (value == null) return '';
  
  const stringValue = String(value);
  
  // If value contains comma, newline, or quote, wrap in quotes and escape quotes
  if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  
  return stringValue;
};

/**
 * Format date for CSV export
 * @param {number|string} timestamp - Unix timestamp or date string
 * @returns {string} - Formatted date string
 */
const formatDateForCSV = (timestamp) => {
  if (!timestamp) return '';
  
  try {
    const date = typeof timestamp === 'number' 
      ? new Date(timestamp * 1000)  // Convert from Unix timestamp
      : new Date(timestamp);
    
    if (isNaN(date.getTime())) return timestamp;
    
    // Format as YYYY-MM-DD HH:MM:SS
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  } catch (err) {
    console.error('Error formatting date:', err);
    return timestamp;
  }
};

/**
 * Format validity status
 * @param {boolean} isValid - Validity status
 * @returns {string} - "Valid" or "Revoked"
 */
const formatValidityStatus = (isValid) => {
  return isValid ? 'Valid' : 'Revoked';
};

/**
 * Generate CSV content from diplomas array
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @returns {string} - CSV content as string
 */
export const generateDiplomaCSV = (diplomas) => {
  if (!diplomas || diplomas.length === 0) {
    return 'No diplomas to export';
  }
  
  // Define CSV headers
  const headers = [
    'Token ID',
    'Student Name',
    'Course',
    'Institution',
    'Diploma ID',
    'Issue Date',
    'Owner Address',
    'Validity Status',
    'Metadata URI',
  ];
  
  // Create header row
  const headerRow = headers.map(escapeCSVField).join(',');
  
  // Create data rows
  const dataRows = diplomas.map(diploma => {
    const metadata = diploma.metadata || {};
    
    const row = [
      diploma.tokenId || '',
      metadata.studentName || '',
      metadata.courseName || '',
      metadata.institution || '',
      metadata.diplomaId || '',
      formatDateForCSV(diploma.issueDate),
      diploma.recipient || diploma.owner || '',
      formatValidityStatus(diploma.isValid),
      diploma.tokenURI || '',
    ];
    
    return row.map(escapeCSVField).join(',');
  });
  
  // Combine header and data rows
  const csvContent = [headerRow, ...dataRows].join('\n');
  
  return csvContent;
};

/**
 * Generate filename with timestamp
 * @param {string} prefix - Filename prefix
 * @returns {string} - Filename with timestamp
 */
const generateFilename = (prefix = 'diplomas-export') => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  
  return `${prefix}-${year}${month}${day}-${hours}${minutes}${seconds}.csv`;
};

/**
 * Download CSV file
 * @param {string} csvContent - CSV content string
 * @param {string} filename - Optional filename (will be generated if not provided)
 */
export const downloadCSV = (csvContent, filename = null) => {
  if (!csvContent) {
    console.error('No CSV content to download');
    return;
  }
  
  try {
    // Create blob with CSV content
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Create download link
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename || generateFilename());
    link.style.visibility = 'hidden';
    
    // Append to document, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL
    setTimeout(() => URL.revokeObjectURL(url), 100);
    
    return true;
  } catch (err) {
    console.error('Error downloading CSV:', err);
    return false;
  }
};

/**
 * Export diplomas to CSV file
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} filename - Optional filename
 * @returns {boolean} - Success status
 */
export const exportDiplomasToCSV = (diplomas, filename = null) => {
  if (!diplomas || diplomas.length === 0) {
    console.warn('No diplomas to export');
    return false;
  }
  
  const csvContent = generateDiplomaCSV(diplomas);
  return downloadCSV(csvContent, filename);
};

/**
 * Get export summary
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @returns {Object} - Export summary statistics
 */
export const getExportSummary = (diplomas) => {
  if (!diplomas || diplomas.length === 0) {
    return {
      total: 0,
      valid: 0,
      revoked: 0,
    };
  }
  
  const valid = diplomas.filter(d => d.isValid).length;
  const revoked = diplomas.filter(d => !d.isValid).length;
  
  return {
    total: diplomas.length,
    valid,
    revoked,
  };
};

