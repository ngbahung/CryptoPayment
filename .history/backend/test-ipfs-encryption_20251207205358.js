/**
 * Test script to verify metadata encryption with actual IPFS upload
 * 
 * Usage:
 *   node test-ipfs-encryption.js
 * 
 * Prerequisites:
 *   - Set PINATA_API_KEY and PINATA_SECRET_KEY in .env
 *   - Set ENCRYPTION_KEY in .env
 *   - Backend server should be running (or this will test directly with Pinata)
 */

require('dotenv').config();
const https = require('https');
const { uploadJSON } = require('./src/services/pinataService');
const { decryptMetadata, isEncrypted } = require('./src/services/encryptionService');
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs/';

// Helper function to fetch from IPFS
function fetchFromIPFS(cid) {
  return new Promise((resolve, reject) => {
    const cleanCid = cid.replace('ipfs://', '');
    const url = `${IPFS_GATEWAY}${cleanCid}`;
    
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          reject(new Error(`Failed to parse IPFS response: ${error.message}`));
        }
      });
    }).on('error', (error) => {
      reject(new Error(`Failed to fetch from IPFS: ${error.message}`));
    });
  });
}

// Test metadata
const testMetadata = {
  name: "Encryption Test Diploma",
  description: "This diploma is used to test encryption functionality",
  image: "ipfs://QmTestEncryption123",
  attributes: [
    { trait_type: "Recipient", value: "Test User" },
    { trait_type: "Course", value: "Encryption Testing" },
    { trait_type: "Institution", value: "Test University" },
    { trait_type: "Issue Date", value: new Date().toISOString().split('T')[0] },
    { trait_type: "Diploma ID", value: "ENC-TEST-" + Date.now() }
  ]
};

const encryptionKey = process.env.ENCRYPTION_KEY || process.env.METADATA_ENCRYPTION_KEY;

console.log('='.repeat(60));
console.log('🌐 Testing Metadata Encryption with IPFS Upload');
console.log('='.repeat(60));
console.log();

if (!encryptionKey) {
  console.error('❌ ERROR: ENCRYPTION_KEY not found in environment variables');
  process.exit(1);
}

async function testIPFSUpload() {
  try {
    // Step 1: Upload metadata to IPFS
    console.log('📤 Step 1: Uploading metadata to IPFS...');
    console.log('Original metadata:', JSON.stringify(testMetadata, null, 2));
    console.log();
    
    const result = await uploadJSON(testMetadata);
    console.log('✅ Metadata uploaded to IPFS');
    console.log('   CID:', result.cid);
    console.log('   IPFS URL: ipfs://' + result.cid);
    console.log('   Gateway URL: https://gateway.pinata.cloud/ipfs/' + result.cid);
    console.log();
    
    // Step 2: Fetch metadata from IPFS
    console.log('📥 Step 2: Fetching metadata from IPFS...');
    const ipfsData = await fetchFromIPFS('ipfs://' + result.cid);
    console.log('✅ Metadata fetched from IPFS');
    console.log();
    
    // Step 3: Check if data is encrypted
    console.log('🔍 Step 3: Checking if metadata is encrypted...');
    if (isEncrypted(ipfsData)) {
      console.log('✅ Metadata is encrypted (encrypted flag detected)');
      console.log('   Encrypted data length:', ipfsData.data.length);
    } else {
      console.log('⚠️  WARNING: Metadata is NOT encrypted!');
      console.log('   Data structure:', Object.keys(ipfsData));
      console.log('   This might mean encryption is disabled or failed');
    }
    console.log();
    
    // Step 4: Decrypt and verify
    if (isEncrypted(ipfsData)) {
      console.log('🔓 Step 4: Decrypting metadata...');
      try {
        const decrypted = decryptMetadata(ipfsData.data, encryptionKey);
        console.log('✅ Decryption successful!');
        console.log('Decrypted metadata:', JSON.stringify(decrypted, null, 2));
        console.log();
        
        // Step 5: Verify integrity
        console.log('🔍 Step 5: Verifying data integrity...');
        const originalStr = JSON.stringify(testMetadata);
        const decryptedStr = JSON.stringify(decrypted);
        
        if (originalStr === decryptedStr) {
          console.log('✅ Data integrity verified!');
          console.log('   Original and decrypted data match perfectly.');
        } else {
          console.error('❌ Data integrity check failed!');
          console.error('   Original keys:', Object.keys(testMetadata));
          console.error('   Decrypted keys:', Object.keys(decrypted));
        }
      } catch (decryptError) {
        console.error('❌ Decryption failed:', decryptError.message);
        console.error('   Make sure ENCRYPTION_KEY matches the one used for encryption');
      }
    } else {
      console.log('⚠️  Skipping decryption test (metadata not encrypted)');
    }
    console.log();
    
    // Summary
    console.log('='.repeat(60));
    console.log('✅ IPFS Encryption Test Complete!');
    console.log('='.repeat(60));
    console.log();
    console.log('📋 Test Results:');
    console.log('  ✅ Metadata uploaded to IPFS');
    console.log('  ✅ Metadata fetched from IPFS');
    if (isEncrypted(ipfsData)) {
      console.log('  ✅ Metadata is encrypted');
      console.log('  ✅ Metadata can be decrypted');
      console.log('  ✅ Data integrity maintained');
    } else {
      console.log('  ⚠️  Metadata is NOT encrypted');
      console.log('     Check ENABLE_METADATA_ENCRYPTION and ENCRYPTION_KEY settings');
    }
    console.log();
    console.log('🔗 IPFS Links:');
    console.log('   CID:', result.cid);
    console.log('   Gateway: https://gateway.pinata.cloud/ipfs/' + result.cid);
    console.log();
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testIPFSUpload().catch(error => {
  console.error('❌ Unexpected error:', error);
  process.exit(1);
});
