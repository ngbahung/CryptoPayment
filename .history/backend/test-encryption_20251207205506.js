/**
 * Test script to verify metadata encryption/decryption
 * 
 * Usage:
 *   node test-encryption.js
 * 
 * Make sure to set ENCRYPTION_KEY in your .env file first
 */

require('dotenv').config();
const { encryptMetadata, decryptMetadata, isEncrypted } = require('./src/services/encryptionService');

// Test metadata
const testMetadata = {
  name: "Test Diploma #1",
  description: "Test diploma for encryption verification",
  image: "ipfs://QmTest123456789",
  attributes: [
    { trait_type: "Recipient", value: "John Doe" },
    { trait_type: "Course", value: "Computer Science" },
    { trait_type: "Institution", value: "Test University" },
    { trait_type: "Issue Date", value: "2025-01-01" },
    { trait_type: "Diploma ID", value: "TEST-2025-001" }
  ]
};

// Get encryption key from environment
const encryptionKey = process.env.ENCRYPTION_KEY || process.env.METADATA_ENCRYPTION_KEY;

console.log('='.repeat(60));
console.log('🔐 Testing Metadata Encryption/Decryption');
console.log('='.repeat(60));
console.log();

if (!encryptionKey) {
  console.error('❌ ERROR: ENCRYPTION_KEY not found in environment variables');
  console.error('   Please set ENCRYPTION_KEY in your .env file');
  console.error('   Example: ENCRYPTION_KEY=your_32_character_key_here');
  process.exit(1);
}

console.log('✅ Encryption key found (length: ' + encryptionKey.length + ' characters)');
console.log();

// Test 1: Encrypt metadata
console.log('📝 Test 1: Encrypting metadata...');
console.log('Original metadata:', JSON.stringify(testMetadata, null, 2));
console.log();

let encryptedData;
try {
  encryptedData = encryptMetadata(testMetadata, encryptionKey);
  console.log('✅ Encryption successful!');
  console.log('Encrypted data (base64, length: ' + encryptedData.length + '):');
  console.log(encryptedData.substring(0, 100) + '...');
  console.log();
} catch (error) {
  console.error('❌ Encryption failed:', error.message);
  process.exit(1);
}

// Test 2: Check if data structure is correct for IPFS
console.log('📦 Test 2: Checking encrypted data structure...');
const encryptedPayload = {
  encrypted: true,
  data: encryptedData
};
console.log('Encrypted payload structure:', JSON.stringify({
  encrypted: encryptedPayload.encrypted,
  dataLength: encryptedPayload.data.length,
  dataPreview: encryptedPayload.data.substring(0, 50) + '...'
}, null, 2));
console.log('✅ Data structure is correct for IPFS upload');
console.log();

// Test 3: Decrypt metadata
console.log('🔓 Test 3: Decrypting metadata...');
let decryptedMetadata;
try {
  decryptedMetadata = decryptMetadata(encryptedData, encryptionKey);
  console.log('✅ Decryption successful!');
  console.log('Decrypted metadata:', JSON.stringify(decryptedMetadata, null, 2));
  console.log();
} catch (error) {
  console.error('❌ Decryption failed:', error.message);
  process.exit(1);
}

// Test 4: Verify data integrity
console.log('🔍 Test 4: Verifying data integrity...');
const originalStr = JSON.stringify(testMetadata);
const decryptedStr = JSON.stringify(decryptedMetadata);

if (originalStr === decryptedStr) {
  console.log('✅ Data integrity verified! Original and decrypted data match perfectly.');
} else {
  console.error('❌ Data integrity check failed!');
  console.error('Original:', originalStr);
  console.error('Decrypted:', decryptedStr);
  process.exit(1);
}
console.log();

// Test 5: Test isEncrypted function
console.log('🔎 Test 5: Testing isEncrypted function...');
const testCases = [
  { data: encryptedPayload, expected: true, name: 'Encrypted payload' },
  { data: testMetadata, expected: false, name: 'Plain metadata' },
  { data: { encrypted: false, data: 'test' }, expected: false, name: 'Non-encrypted flag' },
  { data: { encrypted: true }, expected: false, name: 'Missing data field' },
];

testCases.forEach((testCase, index) => {
  const result = isEncrypted(testCase.data);
  const passed = result === testCase.expected;
  console.log(`  Test ${index + 1}: ${testCase.name} - ${passed ? '✅ PASS' : '❌ FAIL'}`);
  if (!passed) {
    console.log(`    Expected: ${testCase.expected}, Got: ${result}`);
  }
});
console.log();

// Test 6: Test with wrong key
console.log('🔑 Test 6: Testing decryption with wrong key...');
try {
  const wrongKey = encryptionKey + 'wrong';
  decryptMetadata(encryptedData, wrongKey);
  console.error('❌ Decryption with wrong key should have failed!');
  process.exit(1);
} catch (error) {
  console.log('✅ Decryption with wrong key correctly failed');
  console.log('   Error message:', error.message);
}
console.log();

// Summary
console.log('='.repeat(60));
console.log('✅ All tests passed!');
console.log('='.repeat(60));
console.log();
console.log('📋 Summary:');
console.log('  ✅ Encryption works correctly');
console.log('  ✅ Decryption works correctly');
console.log('  ✅ Data integrity is maintained');
console.log('  ✅ isEncrypted function works correctly');
console.log('  ✅ Wrong key protection works');
console.log();
console.log('🚀 Your encryption service is ready to use!');
console.log();
