# Batch Diploma Issuance - Deployment Guide

This guide covers deploying the updated DiplomaManager contract with batch issuance functionality.

## Changes Made

The `DiplomaManager.sol` contract now includes a new `batchIssueDiploma` function that allows issuing multiple diplomas in a single transaction, significantly reducing gas costs for bulk issuance.

## Pre-Deployment Steps

### 1. Run Tests

Before deploying, ensure all tests pass:

```bash
cd smart-contract
npm test
```

This will run:
- All existing DiplomaManager tests
- New batch issuance tests (`DiplomaManager.batch.test.ts`)

### 2. Compile Contracts

Compile the updated contracts:

```bash
npx hardhat compile
```

This will:
- Compile the updated `DiplomaManager.sol`
- Generate updated ABIs in the `artifacts` folder

## Deployment Options

### Option 1: Deploy New Contract (Recommended for Testing)

Deploy a fresh instance of both contracts:

```bash
npx hardhat run scripts/deploy-all.ts --network sepolia
```

This will:
1. Deploy EDU Token
2. Deploy DiplomaManager (with batch functionality)
3. Configure contracts
4. Save deployment addresses to `deployed-addresses.json`
5. **Automatically copy ABIs to frontend** (`front-end/my-dapp/src/contracts/`)

### Option 2: Use Existing Contracts (If Already Deployed)

If you have already deployed contracts and want to test locally:

1. **Compile to generate updated ABI:**
   ```bash
   npx hardhat compile
   ```

2. **Manually copy updated ABI to frontend:**
   ```bash
   # Copy DiplomaManager ABI with new batch function
   cp artifacts/contracts/DiplomaManager.sol/DiplomaManager.json \
      ../front-end/my-dapp/src/contracts/DiplomaManager.json
   ```

3. **Update the address in the ABI file** to match your deployed contract address

⚠️ **Note:** You won't have the batch function on the existing contract. You'll need to deploy a new contract to use batch issuance.

## Post-Deployment Steps

### 1. Verify Contracts on Etherscan (Optional)

```bash
# Verify EDU Token
npx hardhat verify --network sepolia <EDU_TOKEN_ADDRESS> 1000000

# Verify DiplomaManager
npx hardhat verify --network sepolia <DIPLOMA_MANAGER_ADDRESS>
```

### 2. Grant Issuer Role

If you need to grant ISSUER_ROLE to additional addresses:

```bash
# Using Hardhat console
npx hardhat console --network sepolia

# In console:
const DiplomaManager = await ethers.getContractFactory("DiplomaManager");
const contract = await DiplomaManager.attach("YOUR_CONTRACT_ADDRESS");
await contract.addIssuer("ISSUER_ADDRESS");
```

### 3. Fund Issuer Account

Ensure the issuer account has:
- Sufficient Sepolia ETH for gas fees
- EDU tokens for diploma issuance
- Approved allowance for DiplomaManager contract

### 4. Test the Frontend

Start the frontend application:

```bash
cd ../front-end/my-dapp
npm start
```

Navigate to the "📚 Batch Issue" tab and test:
1. CSV upload functionality
2. Manual entry with multiple rows
3. Batch transaction submission
4. Token ID retrieval

## Testing Batch Issuance

### Test Scenario 1: Small Batch (CSV)

1. Download the CSV template from the UI
2. Fill in 3-5 diploma entries
3. Upload and submit
4. Verify all diplomas were minted

### Test Scenario 2: Manual Entry

1. Click "Add Entry" button 2-3 times
2. Fill in diploma details for each entry
3. Submit batch
4. Check token IDs in success message

### Test Scenario 3: Large Batch

1. Create CSV with 10-20 entries
2. Upload and verify preview
3. Submit batch
4. Monitor gas usage in transaction

## Gas Comparison

Run the gas efficiency test:

```bash
cd smart-contract
npx hardhat test test/DiplomaManager.batch.test.ts --grep "gas efficient"
```

This will show gas savings of batch issuance vs. multiple single issuances.

## Troubleshooting

### Issue: "Method not found" error

**Solution:** The ABI file is outdated. Recompile and copy the new ABI to frontend.

### Issue: Transaction fails with "insufficient allowance"

**Solution:** Approve enough tokens for the total batch cost:
- Cost = (Number of Diplomas) × (Issuance Price)
- Example: 10 diplomas × 100 EDU = 1000 EDU required allowance

### Issue: CSV parsing errors

**Solution:** 
- Ensure CSV follows the template format
- Check for proper date format (YYYY-MM-DD)
- Validate all wallet addresses
- Remove empty rows

### Issue: Gas estimation fails

**Solution:**
- Reduce batch size (try 5-10 diplomas at a time)
- Ensure sufficient ETH balance for gas
- Check network congestion

## Security Considerations

1. **Access Control:** Only addresses with ISSUER_ROLE can batch issue diplomas
2. **Payment Required:** Total payment (price × quantity) must be approved and transferred
3. **Validation:** All recipient addresses and metadata URIs are validated
4. **Events:** Each diploma emits a DiplomaIssued event for tracking

## Next Steps

After successful deployment:

1. ✅ Test single diploma issuance (existing functionality)
2. ✅ Test batch diploma issuance with CSV
3. ✅ Test batch diploma issuance with manual entry
4. ✅ Verify gas savings
5. ✅ Update documentation
6. ✅ Train issuers on new functionality

## Support

For issues or questions:
- Check test output for detailed error messages
- Review contract events in Etherscan
- Verify ABI matches deployed contract
- Ensure all dependencies are up to date

