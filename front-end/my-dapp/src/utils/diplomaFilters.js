/**
 * Diploma Filtering and Sorting Utilities
 * Client-side filtering and sorting for diploma data
 */

/**
 * Filter diplomas by search query (case-insensitive)
 * Searches across: student name, diploma ID, course, institution
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} searchQuery - Search query string
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasBySearch = (diplomas, searchQuery) => {
  if (!searchQuery || searchQuery.trim() === '') {
    return diplomas;
  }
  
  const query = searchQuery.toLowerCase().trim();
  
  return diplomas.filter(diploma => {
    const metadata = diploma.metadata || {};
    
    const studentName = (metadata.studentName || '').toLowerCase();
    const diplomaId = (metadata.diplomaId || '').toLowerCase();
    const course = (metadata.courseName || '').toLowerCase();
    const institution = (metadata.institution || '').toLowerCase();
    const tokenId = (diploma.tokenId || '').toString().toLowerCase();
    
    return (
      studentName.includes(query) ||
      diplomaId.includes(query) ||
      course.includes(query) ||
      institution.includes(query) ||
      tokenId.includes(query)
    );
  });
};

/**
 * Filter diplomas by date range
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string|null} startDate - Start date (YYYY-MM-DD) or null
 * @param {string|null} endDate - End date (YYYY-MM-DD) or null
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasByDateRange = (diplomas, startDate, endDate) => {
  if (!startDate && !endDate) {
    return diplomas;
  }
  
  return diplomas.filter(diploma => {
    if (!diploma.issueDate) return false;
    
    // Convert issue date to timestamp (assuming it's in seconds)
    const issueTimestamp = typeof diploma.issueDate === 'number' 
      ? diploma.issueDate * 1000  // Convert to milliseconds
      : new Date(diploma.issueDate).getTime();
    
    const issueDate = new Date(issueTimestamp);
    
    // Check start date
    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      if (issueDate < start) return false;
    }
    
    // Check end date
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (issueDate > end) return false;
    }
    
    return true;
  });
};

/**
 * Filter diplomas by validity status
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} validityFilter - "all", "valid", or "revoked"
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasByValidity = (diplomas, validityFilter) => {
  if (!validityFilter || validityFilter === 'all') {
    return diplomas;
  }
  
  if (validityFilter === 'valid') {
    return diplomas.filter(diploma => diploma.isValid === true);
  }
  
  if (validityFilter === 'revoked') {
    return diplomas.filter(diploma => diploma.isValid === false);
  }
  
  return diplomas;
};

/**
 * Filter diplomas by institution(s)
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {Array<string>} institutions - Array of institution names
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasByInstitution = (diplomas, institutions) => {
  if (!institutions || institutions.length === 0) {
    return diplomas;
  }
  
  return diplomas.filter(diploma => {
    const metadata = diploma.metadata || {};
    const institution = (metadata.institution || '').toLowerCase();
    
    return institutions.some(inst => inst.toLowerCase() === institution);
  });
};

/**
 * Filter diplomas by course(s)
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {Array<string>} courses - Array of course names
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasByCourse = (diplomas, courses) => {
  if (!courses || courses.length === 0) {
    return diplomas;
  }
  
  return diplomas.filter(diploma => {
    const metadata = diploma.metadata || {};
    const course = (metadata.courseName || '').toLowerCase();
    
    return courses.some(c => c.toLowerCase() === course);
  });
};

/**
 * Sort diplomas by specified field and direction
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} sortBy - Field to sort by: "date", "name", "course", "institution", "tokenId"
 * @param {string} direction - Sort direction: "asc" or "desc"
 * @returns {Array<Object>} - Sorted diplomas (creates new array)
 */
export const sortDiplomas = (diplomas, sortBy = 'date', direction = 'desc') => {
  if (!diplomas || diplomas.length === 0) {
    return diplomas;
  }
  
  const sorted = [...diplomas];
  const directionMultiplier = direction === 'asc' ? 1 : -1;
  
  // Helper function to convert BigInt or other types to Number safely
  const toNumber = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'bigint') return Number(value);
    if (typeof value === 'string') {
      const parsed = parseInt(value, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    return Number(value) || 0;
  };
  
  sorted.sort((a, b) => {
    let aValue, bValue;
    
    switch (sortBy) {
      case 'date':
        // Convert BigInt to Number for comparison
        aValue = toNumber(a.issueDate);
        bValue = toNumber(b.issueDate);
        return (aValue - bValue) * directionMultiplier;
      
      case 'name':
        aValue = (a.metadata?.studentName || '').toLowerCase();
        bValue = (b.metadata?.studentName || '').toLowerCase();
        return aValue.localeCompare(bValue) * directionMultiplier;
      
      case 'course':
        aValue = (a.metadata?.courseName || '').toLowerCase();
        bValue = (b.metadata?.courseName || '').toLowerCase();
        return aValue.localeCompare(bValue) * directionMultiplier;
      
      case 'institution':
        aValue = (a.metadata?.institution || '').toLowerCase();
        bValue = (b.metadata?.institution || '').toLowerCase();
        return aValue.localeCompare(bValue) * directionMultiplier;
      
      case 'tokenId':
        // Convert BigInt or string to Number for comparison
        aValue = toNumber(a.tokenId);
        bValue = toNumber(b.tokenId);
        return (aValue - bValue) * directionMultiplier;
      
      default:
        return 0;
    }
  });
  
  return sorted;
};

/**
 * Apply all filters to diplomas
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {Object} filters - Filter configuration object
 * @returns {Array<Object>} - Filtered diplomas
 */
export const applyAllFilters = (diplomas, filters) => {
  if (!diplomas || diplomas.length === 0) {
    return diplomas;
  }
  
  let result = diplomas;
  
  // Apply search filter
  if (filters.searchQuery) {
    result = filterDiplomasBySearch(result, filters.searchQuery);
  }
  
  // Apply date range filter
  if (filters.startDate || filters.endDate) {
    result = filterDiplomasByDateRange(result, filters.startDate, filters.endDate);
  }
  
  // Apply validity filter
  if (filters.validityFilter) {
    result = filterDiplomasByValidity(result, filters.validityFilter);
  }
  
  // Apply institution filter
  if (filters.institutions && filters.institutions.length > 0) {
    result = filterDiplomasByInstitution(result, filters.institutions);
  }
  
  // Apply course filter
  if (filters.courses && filters.courses.length > 0) {
    result = filterDiplomasByCourse(result, filters.courses);
  }
  
  // Apply sorting
  if (filters.sortBy) {
    result = sortDiplomas(result, filters.sortBy, filters.sortDirection);
  }
  
  return result;
};

/**
 * Filter diplomas by issuer address
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} issuerAddress - Issuer address to filter by
 * @returns {Array<Object>} - Filtered diplomas
 */
export const filterDiplomasByIssuer = (diplomas, issuerAddress) => {
  if (!issuerAddress) {
    return diplomas;
  }
  
  const issuerLower = issuerAddress.toLowerCase();
  
  return diplomas.filter(diploma => {
    // Check if diploma has issuer information
    if (diploma.issuer) {
      return diploma.issuer.toLowerCase() === issuerLower;
    }
    // If no issuer info, exclude from results (or include all if you prefer)
    return false;
  });
};

/**
 * Extract unique values from diplomas for a given field
 * Used to populate filter dropdowns
 * @param {Array<Object>} diplomas - Array of diploma objects
 * @param {string} field - Field to extract: "institution" or "course"
 * @returns {Array<string>} - Sorted array of unique values
 */
export const extractUniqueValues = (diplomas, field) => {
  if (!diplomas || diplomas.length === 0) {
    return [];
  }
  
  const values = new Set();
  
  diplomas.forEach(diploma => {
    const metadata = diploma.metadata || {};
    let value;
    
    if (field === 'institution') {
      value = metadata.institution;
    } else if (field === 'course') {
      value = metadata.courseName;
    }
    
    if (value && value.trim() !== '') {
      values.add(value.trim());
    }
  });
  
  // Convert to array and sort alphabetically
  return Array.from(values).sort((a, b) => a.localeCompare(b));
};

/**
 * Get active filter count
 * @param {Object} filters - Filter configuration object
 * @returns {number} - Number of active filters
 */
export const getActiveFilterCount = (filters) => {
  let count = 0;
  
  if (filters.searchQuery && filters.searchQuery.trim() !== '') count++;
  if (filters.startDate) count++;
  if (filters.endDate) count++;
  if (filters.validityFilter && filters.validityFilter !== 'all') count++;
  if (filters.institutions && filters.institutions.length > 0) count += filters.institutions.length;
  if (filters.courses && filters.courses.length > 0) count += filters.courses.length;
  if (filters.issuerAddress) count++;
  
  return count;
};

/**
 * Create empty filter object
 * @returns {Object} - Empty filter configuration
 */
export const createEmptyFilters = () => ({
  searchQuery: '',
  startDate: null,
  endDate: null,
  validityFilter: 'all',
  institutions: [],
  courses: [],
  issuerAddress: null, // Filter by issuer address
  sortBy: 'date',
  sortDirection: 'desc',
});

