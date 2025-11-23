import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the compiled artifact
const artifactPath = path.join(__dirname, '..', 'artifacts', 'contracts', 'DiplomaManager.sol', 'DiplomaManager.json');
const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));

// Read the existing frontend contract file
const frontendPath = path.join(__dirname, '..', '..', 'front-end', 'my-dapp', 'src', 'contracts', 'DiplomaManager.json');
const existingContract = JSON.parse(fs.readFileSync(frontendPath, 'utf8'));

// Update the ABI while keeping the existing address
const updatedContract = {
  address: existingContract.address, // Keep existing address
  abi: artifact.abi // Update with new ABI
};

// Write back to frontend
fs.writeFileSync(frontendPath, JSON.stringify(updatedContract, null, 2));

console.log('✅ DiplomaManager ABI updated successfully!');
console.log('   Address (unchanged):', existingContract.address);
console.log('   ABI updated with batch function');
console.log('   File:', frontendPath);

