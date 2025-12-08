import { fetchFromIPFS } from './ipfsService';

/**
 * Metadata Cache Service
 * Provides caching and batch fetching for IPFS metadata
 */

const CACHE_KEY_PREFIX = 'diploma_metadata_';
const CACHE_EXPIRY_KEY = 'cache_expiry_';
const DEFAULT_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// In-memory cache for fast access during session
const memoryCache = new Map();

/**
 * Get cache key for a CID
 */
const getCacheKey = (cid) => `${CACHE_KEY_PREFIX}${cid}`;
const getExpiryKey = (cid) => `${CACHE_EXPIRY_KEY}${cid}`;

/**
 * Check if cache entry is expired
 */
const isExpired = (cid) => {
  const expiryKey = getExpiryKey(cid);
  const expiry = localStorage.getItem(expiryKey);
  
  if (!expiry) return true;
  
  return Date.now() > parseInt(expiry, 10);
};

/**
 * Get metadata from cache (memory or localStorage)
 * @param {string} cid - IPFS CID or URI
 * @returns {Object|null} - Cached metadata or null if not found/expired
 */
export const getCachedMetadata = (cid) => {
  if (!cid) return null;
  
  // Extract CID from URI if needed (ipfs://QmXxXx or just QmXxXx)
  const cleanCid = cid.replace('ipfs://', '').split('/')[0];
  
  // Check memory cache first
  if (memoryCache.has(cleanCid)) {
    return memoryCache.get(cleanCid);
  }
  
  // Check localStorage
  const cacheKey = getCacheKey(cleanCid);
  const cached = localStorage.getItem(cacheKey);
  
  if (cached && !isExpired(cleanCid)) {
    try {
      const parsed = JSON.parse(cached);
      // Store in memory cache for faster access
      memoryCache.set(cleanCid, parsed);
      return parsed;
    } catch (err) {
      console.error('Error parsing cached metadata:', err);
      // Remove corrupted cache entry
      localStorage.removeItem(cacheKey);
      localStorage.removeItem(getExpiryKey(cleanCid));
    }
  }
  
  // Remove expired entry
  if (cached) {
    localStorage.removeItem(cacheKey);
    localStorage.removeItem(getExpiryKey(cleanCid));
  }
  
  return null;
};

/**
 * Save metadata to cache
 * @param {string} cid - IPFS CID or URI
 * @param {Object} metadata - Metadata to cache
 * @param {number} ttl - Time to live in milliseconds
 */
export const setCachedMetadata = (cid, metadata, ttl = DEFAULT_TTL) => {
  if (!cid || !metadata) return;
  
  const cleanCid = cid.replace('ipfs://', '').split('/')[0];
  
  // Store in memory cache
  memoryCache.set(cleanCid, metadata);
  
  // Store in localStorage with expiry
  try {
    const cacheKey = getCacheKey(cleanCid);
    const expiryKey = getExpiryKey(cleanCid);
    const expiryTime = Date.now() + ttl;
    
    localStorage.setItem(cacheKey, JSON.stringify(metadata));
    localStorage.setItem(expiryKey, expiryTime.toString());
  } catch (err) {
    // Handle quota exceeded error
    if (err.name === 'QuotaExceededError') {
      console.warn('LocalStorage quota exceeded, clearing old cache entries');
      clearExpiredCache();
      // Try again after clearing
      try {
        localStorage.setItem(getCacheKey(cleanCid), JSON.stringify(metadata));
        localStorage.setItem(getExpiryKey(cleanCid), (Date.now() + ttl).toString());
      } catch (retryErr) {
        console.error('Failed to cache metadata after clearing:', retryErr);
      }
    } else {
      console.error('Error caching metadata:', err);
    }
  }
};

/**
 * Fetch metadata with caching
 * @param {string} uri - IPFS URI
 * @param {number} retries - Number of retry attempts
 * @returns {Promise<Object|null>} - Metadata object or null on failure
 */
export const fetchMetadataWithCache = async (uri, retries = 3) => {
  if (!uri) return null;
  
  // Check cache first
  const cached = getCachedMetadata(uri);
  if (cached) {
    return cached;
  }
  
  // Fetch from IPFS with retry logic
  let lastError;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const metadata = await fetchFromIPFS(uri);
      
      if (metadata) {
        // Cache the fetched metadata
        setCachedMetadata(uri, metadata);
        return metadata;
      }
    } catch (err) {
      lastError = err;
      console.warn(`Fetch attempt ${attempt + 1} failed for ${uri}:`, err.message);
      
      // Wait before retry (exponential backoff)
      if (attempt < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }
  
  console.error(`Failed to fetch metadata after ${retries} attempts:`, lastError);
  return null;
};

/**
 * Batch fetch multiple metadata URIs with progress tracking
 * @param {Array<string>} uris - Array of IPFS URIs
 * @param {Function} onProgress - Callback function (current, total)
 * @param {number} batchSize - Number of concurrent fetches
 * @returns {Promise<Array<Object>>} - Array of metadata objects (null for failures)
 */
export const batchFetchMetadata = async (uris, onProgress = null, batchSize = 5) => {
  if (!uris || uris.length === 0) return [];
  
  const results = new Array(uris.length);
  const progressTracker = { completed: 0 };
  
  // Helper function to fetch single URI with progress tracking
  const fetchWithProgress = async (uri, index) => {
    try {
      const metadata = await fetchMetadataWithCache(uri);
      results[index] = metadata;
    } catch (err) {
      console.error(`Error fetching metadata for ${uri}:`, err);
      results[index] = null;
    }
    
    progressTracker.completed++;
    if (onProgress) {
      onProgress(progressTracker.completed, uris.length);
    }
  };
  
  // Process URIs in batches to avoid overwhelming the network
  for (let i = 0; i < uris.length; i += batchSize) {
    const batch = uris.slice(i, Math.min(i + batchSize, uris.length));
    const batchPromises = batch.map((uri, batchIndex) => 
      fetchWithProgress(uri, i + batchIndex)
    );
    await Promise.all(batchPromises);
  }
  
  return results;
};

/**
 * Clear expired cache entries from localStorage
 */
export const clearExpiredCache = () => {
  const keys = Object.keys(localStorage);
  let cleared = 0;
  
  for (const key of keys) {
    if (key.startsWith(CACHE_KEY_PREFIX)) {
      const cid = key.replace(CACHE_KEY_PREFIX, '');
      if (isExpired(cid)) {
        localStorage.removeItem(key);
        localStorage.removeItem(getExpiryKey(cid));
        memoryCache.delete(cid);
        cleared++;
      }
    }
  }
  
  console.log(`Cleared ${cleared} expired cache entries`);
  return cleared;
};

/**
 * Clear all cache entries (both memory and localStorage)
 * @param {boolean} includeValid - If true, clear valid entries too
 */
export const clearCache = (includeValid = false) => {
  const keys = Object.keys(localStorage);
  let cleared = 0;
  
  for (const key of keys) {
    if (key.startsWith(CACHE_KEY_PREFIX) || key.startsWith(CACHE_EXPIRY_KEY)) {
      if (includeValid) {
        localStorage.removeItem(key);
        cleared++;
      } else {
        // Only clear expired
        if (key.startsWith(CACHE_KEY_PREFIX)) {
          const cid = key.replace(CACHE_KEY_PREFIX, '');
          if (isExpired(cid)) {
            localStorage.removeItem(key);
            localStorage.removeItem(getExpiryKey(cid));
            cleared++;
          }
        }
      }
    }
  }
  
  // Clear memory cache
  if (includeValid) {
    memoryCache.clear();
  } else {
    // Only clear expired from memory
    for (const [cid] of memoryCache.entries()) {
      if (isExpired(cid)) {
        memoryCache.delete(cid);
      }
    }
  }
  
  console.log(`Cleared ${cleared} cache entries`);
  return cleared;
};

/**
 * Get cache statistics
 */
export const getCacheStats = () => {
  const keys = Object.keys(localStorage);
  let total = 0;
  let expired = 0;
  let totalSize = 0;
  
  for (const key of keys) {
    if (key.startsWith(CACHE_KEY_PREFIX)) {
      total++;
      const cid = key.replace(CACHE_KEY_PREFIX, '');
      if (isExpired(cid)) {
        expired++;
      }
      
      // Estimate size
      const value = localStorage.getItem(key);
      if (value) {
        totalSize += value.length;
      }
    }
  }
  
  return {
    total,
    valid: total - expired,
    expired,
    memoryEntries: memoryCache.size,
    estimatedSize: `${(totalSize / 1024).toFixed(2)} KB`,
  };
};

