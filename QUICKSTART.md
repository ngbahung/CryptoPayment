# 🚀 Quick Start Guide - Diploma DApp

Get up and running with the Diploma DApp in 5 minutes!

## Prerequisites Checklist

- [ ] Node.js v18+ installed
- [ ] MetaMask browser extension installed
- [ ] Git installed

## 🏃 Quick Setup (5 minutes)

### Step 1: Clone & Install (2 min)

```bash
# Clone repository
git clone https://github.com/yourusername/CryptoPayment.git
cd CryptoPayment

# Install smart contract dependencies
cd smart-contract
npm install

# Install frontend dependencies
cd ../front-end/my-dapp
npm install
```

### Step 2: Get Sepolia ETH (1 min)

1. Open MetaMask
2. Switch to Sepolia Test Network
3. Copy your wallet address
4. Visit a faucet: https://sepoliafaucet.com/
5. Request test ETH (wait 1-2 minutes)

### Step 3: Configure Environment (1 min)

Create `smart-contract/.env`:

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_ID
SEPOLIA_PRIVATE_KEY=your_metamask_private_key
ETHERSCAN_API_KEY=your_etherscan_key
```

**Get API Keys:**
- Infura: https://infura.io/ (free account)
- Etherscan: https://etherscan.io/myapikey (free)

**Export MetaMask Private Key:**
1. MetaMask → Click account → Account Details
2. Export Private Key
3. Enter password
4. Copy the key

⚠️ **Security:** NEVER share your private key or commit the .env file!

### Step 4: Deploy Contracts (1 min)

```bash
cd smart-contract

# Test first (optional)
npx hardhat test

# Deploy to Sepolia
npx hardhat run scripts/deploy-all.ts --network sepolia
```

Wait for deployment confirmation. You'll see:
```
✅ EDU Token deployed to: 0x...
✅ DiplomaManager deployed to: 0x...
```

### Step 5: Launch App (<1 min)

```bash
cd ../front-end/my-dapp
npm start
```

Browser opens at `http://localhost:3000`

## ✅ First Actions

### 1. Connect Wallet
- Click "Connect MetaMask"
- Approve connection
- Ensure you're on Sepolia

### 2. Get EDU Tokens
You need EDU tokens for testing. As the contract owner, mint some:

```bash
cd smart-contract
npx hardhat console --network sepolia
```

In console:
```javascript
const EDUToken = await ethers.getContractFactory("EDUToken");
const token = EDUToken.attach("YOUR_TOKEN_ADDRESS_FROM_DEPLOYMENT");
await token.mint("YOUR_WALLET_ADDRESS", ethers.parseEther("10000"));
```

### 3. Approve Tokens
- In DApp, go to "💰 Approve Tokens"
- Enter: 1000 EDU
- Click "Approve"
- Confirm in MetaMask

### 4. Issue Test Diploma
- Go to "🎓 Issue Diploma"
- Fill form:
  - **Recipient**: Your wallet address
  - **Student Name**: Test Student
  - **Course**: Computer Science
  - **Institution**: Test University
  - **Diploma ID**: TEST-001
  - **Date**: Today
- Click "Issue Diploma"
- Confirm in MetaMask
- Wait 15-30 seconds

### 5. View Your Diploma
- Go to "📜 My Diplomas"
- See your newly issued diploma!

### 6. Verify Diploma
- Go to "🔍 Verify"
- Enter token ID: 1
- Click "Verify Diploma"
- View verification details

## 🎉 Success!

You've successfully:
- ✅ Deployed smart contracts to Sepolia
- ✅ Launched the frontend DApp
- ✅ Issued your first diploma NFT
- ✅ Verified its authenticity

## 📚 What's Next?

### Learn More
- Read full [README.md](README.md) for detailed documentation
- Study the smart contracts in `smart-contract/contracts/`
- Explore React components in `front-end/my-dapp/src/components/`

### Customize
- Modify issuance price
- Add custom roles
- Update UI styling
- Add new features

### Deploy to Production
1. Deploy to Ethereum Mainnet (or other networks)
2. Deploy frontend to Vercel/Netlify
3. Set up production IPFS service
4. Configure custom domain

## ⚠️ Troubleshooting

**"Insufficient funds" error**
- Get more Sepolia ETH from faucets

**"Wrong network" warning**
- Click "Switch to Sepolia" in DApp

**Can't see diplomas**
- Wait 30 seconds for blockchain confirmation
- Refresh page
- Check correct wallet is connected

**Transaction failed**
- Ensure you approved enough tokens
- Check you have ETH for gas fees
- Try increasing gas limit

## 💬 Need Help?

- Check [README.md](README.md) troubleshooting section
- Open an issue on GitHub
- Review smart contract tests for examples

## 🔗 Useful Links

- **Sepolia Etherscan**: https://sepolia.etherscan.io/
- **Faucets**: https://sepoliafaucet.com/
- **MetaMask**: https://metamask.io/
- **Hardhat Docs**: https://hardhat.org/

---

Happy building! 🎓⛓️

