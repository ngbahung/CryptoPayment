# 📦 Smart Contract Deployment Guide

Detailed guide for deploying the Diploma DApp smart contracts.

## Prerequisites

- Node.js v18+
- Hardhat installed
- Sepolia ETH in deployer wallet
- Infura account (or other RPC provider)
- Etherscan account (for verification)

## Configuration

### 1. Environment Variables

Create `.env` file in `smart-contract/` directory:

```env
# Required
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
SEPOLIA_PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# Optional (for contract verification)
ETHERSCAN_API_KEY=YOUR_ETHERSCAN_API_KEY
```

### 2. Get Required Keys

#### Infura RPC URL
1. Sign up at https://infura.io/
2. Create new project
3. Copy Sepolia endpoint URL
4. Format: `https://sepolia.infura.io/v3/YOUR_PROJECT_ID`

#### Private Key (from MetaMask)
1. Open MetaMask
2. Click on account icon
3. Account Details → Export Private Key
4. Enter password
5. Copy private key (starts with 0x)

⚠️ **Security Warning:**
- Never share your private key
- Never commit `.env` to git
- Use a test wallet for development
- Store production keys in secure vault

#### Etherscan API Key (Optional)
1. Sign up at https://etherscan.io/
2. My API Keys → Add new API key
3. Copy the key

## Deployment Steps

### 1. Install Dependencies

```bash
cd smart-contract
npm install
```

### 2. Compile Contracts

```bash
npx hardhat compile
```

Expected output:
```
Compiled 15 Solidity files successfully
```

### 3. Run Tests

```bash
# Run all tests
npx hardhat test

# Run with gas reporting
REPORT_GAS=true npx hardhat test

# Run specific test
npx hardhat test test/EDUToken.test.ts
```

All tests should pass:
```
  EDUToken
    ✓ Should set the correct name and symbol
    ✓ Should mint initial supply to owner
    ...
  
  DiplomaManager
    ✓ Should set the correct name and symbol
    ✓ Should grant admin and issuer roles to deployer
    ...

  50 passing (2s)
```

### 4. Get Sepolia Test ETH

You need approximately 0.05 Sepolia ETH for deployment.

**Faucets:**
- https://sepoliafaucet.com/ (Alchemy)
- https://www.infura.io/faucet/sepolia
- https://faucet.quicknode.com/ethereum/sepolia

Check your balance:
```bash
# In Hardhat console
npx hardhat console --network sepolia
> const balance = await ethers.provider.getBalance("YOUR_ADDRESS");
> ethers.formatEther(balance);
```

### 5. Deploy Contracts

```bash
npx hardhat run scripts/deploy-all.ts --network sepolia
```

**Deployment Output:**
```
Deploying contracts with the account: 0x1234...5678
Account balance: 1000000000000000000

1. Deploying EDU Token...
✅ EDU Token deployed to: 0xABCD...EF01

2. Deploying DiplomaManager...
✅ DiplomaManager deployed to: 0x2345...6789

3. Configuring DiplomaManager...
✅ Payment token set to EDU Token
✅ Issuance price set to 100 EDU
✅ Deployer has ISSUER_ROLE by default

✅ Deployment info saved to: deployed-addresses.json
✅ EDUToken ABI copied to frontend
✅ DiplomaManager ABI copied to frontend

===========================================
📋 DEPLOYMENT SUMMARY
===========================================
Network: sepolia
Chain ID: 11155111
Deployer: 0x1234...5678

📄 Contracts:
  EDU Token: 0xABCD...EF01
  DiplomaManager: 0x2345...6789

💰 Token Info:
  Initial Supply: 1,000,000 EDU
  Issuance Price: 100 EDU

🔗 Verification Commands:
  npx hardhat verify --network sepolia 0xABCD...EF01 1000000
  npx hardhat verify --network sepolia 0x2345...6789
===========================================
```

**Files Created:**
- `deployed-addresses.json` - Contract addresses and config
- `front-end/my-dapp/src/contracts/EDUToken.json` - ABI + address
- `front-end/my-dapp/src/contracts/DiplomaManager.json` - ABI + address

### 6. Verify Contracts (Recommended)

Verify on Etherscan for transparency:

```bash
# Verify EDU Token
npx hardhat verify --network sepolia <EDU_TOKEN_ADDRESS> 1000000

# Verify DiplomaManager
npx hardhat verify --network sepolia <DIPLOMA_MANAGER_ADDRESS>
```

Successful verification:
```
Successfully verified contract EDUToken on Etherscan.
https://sepolia.etherscan.io/address/0x...#code
```

## Post-Deployment Configuration

### 1. Verify Deployment

Check on Etherscan:
- EDU Token: https://sepolia.etherscan.io/address/YOUR_TOKEN_ADDRESS
- DiplomaManager: https://sepolia.etherscan.io/address/YOUR_MANAGER_ADDRESS

Verify:
- ✅ Contract is verified (green checkmark)
- ✅ Read Contract tab shows functions
- ✅ Write Contract tab works (connect wallet)

### 2. Distribute EDU Tokens

Users need EDU tokens to issue diplomas. As owner:

```bash
npx hardhat console --network sepolia
```

```javascript
// Get contract instance
const EDUToken = await ethers.getContractFactory("EDUToken");
const token = EDUToken.attach("YOUR_TOKEN_ADDRESS");

// Mint tokens to user
await token.mint("USER_ADDRESS", ethers.parseEther("1000"));

// Check balance
const balance = await token.balanceOf("USER_ADDRESS");
console.log("Balance:", ethers.formatEther(balance), "EDU");
```

### 3. Add Additional Issuers (Optional)

Grant ISSUER_ROLE to other addresses:

```javascript
const DiplomaManager = await ethers.getContractFactory("DiplomaManager");
const manager = DiplomaManager.attach("YOUR_MANAGER_ADDRESS");

// Add issuer
await manager.addIssuer("ISSUER_ADDRESS");

// Verify
const ISSUER_ROLE = await manager.ISSUER_ROLE();
const hasRole = await manager.hasRole(ISSUER_ROLE, "ISSUER_ADDRESS");
console.log("Has issuer role:", hasRole);
```

### 4. Update Issuance Price (Optional)

Change the price to issue diplomas:

```javascript
const manager = DiplomaManager.attach("YOUR_MANAGER_ADDRESS");

// Set new price (e.g., 50 EDU)
await manager.setIssuancePrice(ethers.parseEther("50"));

// Verify
const price = await manager.issuancePrice();
console.log("New price:", ethers.formatEther(price), "EDU");
```

## Testing Deployment

### Manual Testing

1. **Test Token Transfer:**
```javascript
const token = EDUToken.attach("TOKEN_ADDRESS");
await token.transfer("TEST_ADDRESS", ethers.parseEther("100"));
```

2. **Test Diploma Issuance:**
```javascript
// Approve tokens first
await token.approve("MANAGER_ADDRESS", ethers.parseEther("100"));

// Issue diploma
const manager = DiplomaManager.attach("MANAGER_ADDRESS");
await manager.issueDiploma("RECIPIENT_ADDRESS", "ipfs://QmTest123");

// Verify
const balance = await manager.balanceOf("RECIPIENT_ADDRESS");
console.log("Diplomas owned:", balance.toString());
```

3. **Test Verification:**
```javascript
const result = await manager.verifyDiploma(1);
console.log("Valid:", result.isValid);
console.log("Owner:", result.owner);
console.log("Metadata URI:", result.metadataURI);
```

## Deployment Costs (Sepolia)

Approximate gas costs:

| Operation | Gas Used | Cost (Sepolia ETH) |
|-----------|----------|-------------------|
| Deploy EDUToken | ~1,200,000 | ~0.012 ETH |
| Deploy DiplomaManager | ~3,500,000 | ~0.035 ETH |
| Configure | ~200,000 | ~0.002 ETH |
| **Total** | **~4,900,000** | **~0.049 ETH** |

*Actual costs vary based on gas prices*

## Troubleshooting

### "Insufficient funds for gas"
- Get more Sepolia ETH from faucets
- Check balance: `ethers.provider.getBalance(address)`

### "Invalid nonce"
- Reset MetaMask: Settings → Advanced → Reset Account

### "Transaction underpriced"
- Increase gas price in hardhat.config.ts:
```typescript
sepolia: {
  gasPrice: 50000000000, // 50 gwei
}
```

### "Contract verification failed"
- Ensure constructor arguments match
- Check Solidity version matches
- Try manual verification on Etherscan

### "Network unreachable"
- Check Infura/RPC URL is correct
- Verify API key is valid
- Try alternative RPC provider

## Mainnet Deployment

⚠️ **For production use, deploy to Ethereum Mainnet:**

1. **Update configuration:**
```typescript
// hardhat.config.ts
mainnet: {
  type: "http",
  chainType: "l1",
  url: configVariable("MAINNET_RPC_URL"),
  accounts: [configVariable("MAINNET_PRIVATE_KEY")],
}
```

2. **Get Mainnet ETH** (real money!)
   - You'll need 0.1-0.2 ETH for deployment

3. **Deploy:**
```bash
npx hardhat run scripts/deploy-all.ts --network mainnet
```

4. **Verify contracts** on Etherscan

5. **Audit** smart contracts before handling real value

## Additional Networks

### Optimism (Layer 2)
```typescript
optimism: {
  url: "https://mainnet.optimism.io",
  accounts: [configVariable("PRIVATE_KEY")],
  chainId: 10
}
```

### Polygon
```typescript
polygon: {
  url: "https://polygon-rpc.com/",
  accounts: [configVariable("PRIVATE_KEY")],
  chainId: 137
}
```

## Security Best Practices

1. **Use hardware wallet** for mainnet deployments
2. **Audit contracts** before production use
3. **Test thoroughly** on testnet first
4. **Set up multisig** for admin functions
5. **Monitor contracts** with alerts
6. **Keep dependencies updated**
7. **Follow OpenZeppelin security guidelines**

## Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Etherscan API](https://docs.etherscan.io/)
- [Sepolia Faucets](https://sepoliafaucet.com/)

---

Need help? Open an issue on GitHub!

