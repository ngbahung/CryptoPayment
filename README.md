# 🎓 Diploma DApp - Blockchain-based Diploma Management System

A decentralized application for issuing, managing, and verifying educational diplomas as NFTs on the Ethereum blockchain.

## 📋 Overview

This DApp enables educational institutions to issue blockchain-based diplomas that are:
- **Secure**: Stored immutably on the Ethereum blockchain
- **Verifiable**: Anyone can verify the authenticity of a diploma
- **Decentralized**: No single point of failure or control
- **NFT-based**: Each diploma is a unique ERC721 token with metadata stored on IPFS

## 🏗️ Architecture

```
CryptoPayment/
├── smart-contract/          # Solidity smart contracts
│   ├── contracts/
│   │   ├── EDUToken.sol           # ERC20 payment token
│   │   └── DiplomaManager.sol     # ERC721 diploma NFT
│   ├── scripts/
│   │   └── deploy-all.ts          # Deployment script
│   ├── test/                      # Contract tests
│   └── hardhat.config.ts          # Hardhat configuration
│
├── front-end/my-dapp/       # React frontend
│   └── src/
│       ├── components/            # React components
│       ├── hooks/                 # Custom hooks
│       ├── services/              # IPFS & API services
│       ├── utils/                 # Utility functions
│       └── contracts/             # Contract ABIs
│
└── README.md
```

## 🛠️ Technology Stack

### Blockchain & Smart Contracts
- **Solidity** - Smart contract language
- **Hardhat** - Development environment, testing, deployment
- **OpenZeppelin** - Secure, audited contract libraries
  - ERC20 - Payment token standard
  - ERC721 - NFT standard
  - AccessControl - Role-based permissions
  - Ownable - Ownership management

### Frontend DApp
- **React.js** - UI framework
- **Ethers.js** - Blockchain interaction library
- **MetaMask** - Wallet connection & transaction signing

### Storage & APIs
- **IPFS** - Decentralized file storage
- **Pinata** - IPFS pinning service

### Network
- **Sepolia Testnet** - Ethereum test network

## 🚀 Getting Started

### Prerequisites

1. **Node.js** (v18 or higher)
2. **MetaMask** browser extension
3. **Sepolia ETH** (from faucets)
4. **Git**

### Installation

#### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/CryptoPayment.git
cd CryptoPayment
```

#### 2. Install Smart Contract Dependencies
```bash
cd smart-contract
npm install
```

#### 3. Install Frontend Dependencies
```bash
cd ../front-end/my-dapp
npm install
```

### Configuration

#### 1. Smart Contract Environment Setup

Create `smart-contract/.env` file:
```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID
SEPOLIA_PRIVATE_KEY=your_private_key_here
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

⚠️ **Security Warning**: Never commit your `.env` file or share your private keys!

**Getting API Keys:**
- **Infura RPC URL**: Sign up at [infura.io](https://infura.io/)
- **Private Key**: Export from MetaMask (Account Details → Export Private Key)
- **Etherscan API Key**: Get from [etherscan.io/myapikey](https://etherscan.io/myapikey)

#### 2. Get Sepolia Test ETH

You'll need Sepolia ETH for:
- Deploying contracts (~0.05 ETH)
- Interacting with contracts (~0.01 ETH per transaction)

**Sepolia Faucets:**
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)
- [Infura Sepolia Faucet](https://www.infura.io/faucet/sepolia)
- [QuickNode Faucet](https://faucet.quicknode.com/ethereum/sepolia)

## 📦 Deployment

### Step 1: Deploy Smart Contracts

```bash
cd smart-contract

# Run tests first
npx hardhat test

# Deploy to Sepolia
npx hardhat run scripts/deploy-all.ts --network sepolia
```

The deployment script will:
1. Deploy EDU Token (ERC20)
2. Deploy DiplomaManager (ERC721)
3. Configure contracts
4. Save addresses to `deployed-addresses.json`
5. Copy ABIs to frontend

**Expected Output:**
```
Deploying contracts with the account: 0x...
Account balance: 1000000000000000000

1. Deploying EDU Token...
✅ EDU Token deployed to: 0x...

2. Deploying DiplomaManager...
✅ DiplomaManager deployed to: 0x...

3. Configuring DiplomaManager...
✅ Payment token set to EDU Token
✅ Issuance price set to 100 EDU
```

### Step 2: Verify Contracts on Etherscan (Optional)

```bash
npx hardhat verify --network sepolia <EDU_TOKEN_ADDRESS> 1000000
npx hardhat verify --network sepolia <DIPLOMA_MANAGER_ADDRESS>
```

### Step 3: Start Frontend

```bash
cd front-end/my-dapp
npm start
```

The app will open at `http://localhost:3000`

## 📱 Using the DApp

### 1. Connect Wallet
- Click "Connect MetaMask" in the header
- Approve the connection in MetaMask
- Ensure you're on Sepolia network

### 2. Get EDU Tokens
For testing, you need EDU tokens. Options:
- Contact the contract owner to transfer some
- Or mint some if you're the owner:
  ```javascript
  // Using Hardhat console
  const token = await ethers.getContractAt("EDUToken", "TOKEN_ADDRESS");
  await token.mint("YOUR_ADDRESS", ethers.parseEther("1000"));
  ```

### 3. Approve Tokens
- Navigate to "💰 Approve Tokens" tab
- Enter amount to approve (e.g., 1000 EDU)
- Click "Approve EDU Tokens"
- Confirm transaction in MetaMask

### 4. Issue a Diploma
- Navigate to "🎓 Issue Diploma" tab
- Fill in diploma details:
  - Recipient wallet address
  - Student name
  - Course name
  - Institution name
  - Diploma ID
  - Issue date
- (Optional) Upload diploma PDF/image
- Click "Issue Diploma"
- Confirm transaction in MetaMask

### 5. View Diplomas
- Navigate to "📜 My Diplomas" tab
- See all diplomas you own
- Click on diploma to view details

### 6. Verify a Diploma
- Navigate to "🔍 Verify" tab
- Enter diploma token ID
- Click "Verify Diploma"
- View verification results and diploma details

## 🧪 Testing

### Smart Contract Tests

```bash
cd smart-contract

# Run all tests
npx hardhat test

# Run with coverage
npx hardhat coverage

# Run specific test file
npx hardhat test test/EDUToken.test.ts
npx hardhat test test/DiplomaManager.test.ts
```

**Test Coverage:**
- ✅ Token deployment and configuration
- ✅ Token transfers and approvals
- ✅ Diploma issuance with payment
- ✅ Access control (admin/issuer roles)
- ✅ Diploma verification
- ✅ Diploma revocation
- ✅ Edge cases and error handling

### Frontend Testing

```bash
cd front-end/my-dapp
npm test
```

## 🔐 Smart Contract Details

### EDUToken (ERC20)
**Address**: (Deployed on Sepolia - see deployed-addresses.json)

**Key Functions:**
- `transfer(address to, uint256 amount)` - Transfer tokens
- `approve(address spender, uint256 amount)` - Approve spending
- `mint(address to, uint256 amount)` - Mint new tokens (owner only)
- `burn(address from, uint256 amount)` - Burn tokens (owner only)

**Token Details:**
- Name: Education Token
- Symbol: EDU
- Decimals: 18
- Initial Supply: 1,000,000 EDU

### DiplomaManager (ERC721)
**Address**: (Deployed on Sepolia - see deployed-addresses.json)

**Key Functions:**
- `issueDiploma(address recipient, string metadataURI)` - Issue diploma NFT (requires payment)
- `verifyDiploma(uint256 tokenId)` - Verify diploma authenticity
- `getDiplomaInfo(uint256 tokenId)` - Get diploma details
- `setIssuancePrice(uint256 price)` - Set issuance price (admin only)
- `addIssuer(address issuer)` - Add authorized issuer (admin only)
- `revokeDiploma(uint256 tokenId)` - Revoke diploma (admin only)

**Roles:**
- `ADMIN_ROLE` - Can configure contract, manage issuers
- `ISSUER_ROLE` - Can issue diplomas

**Configuration:**
- Default Issuance Price: 100 EDU tokens
- Payment Token: EDU Token address

## 🌐 IPFS Integration

### Metadata Structure

Each diploma NFT has metadata stored on IPFS:

```json
{
  "name": "Diploma #1",
  "description": "Diploma for John Doe",
  "image": "ipfs://QmXxXxXx...",
  "attributes": [
    {"trait_type": "Recipient", "value": "John Doe"},
    {"trait_type": "Course", "value": "Computer Science"},
    {"trait_type": "Institution", "value": "University Name"},
    {"trait_type": "Issue Date", "value": "2025-11-22"},
    {"trait_type": "Diploma ID", "value": "CERT-2025-001"}
  ]
}
```

### IPFS Setup

The project includes a backend API for IPFS uploads via Pinata:

1. Sign up at [pinata.cloud](https://pinata.cloud/)
2. Generate API keys (enable pinFileToIPFS and pinJSONToIPFS permissions)
3. Configure backend `.env` file with your Pinata credentials
4. Start the backend server: `cd backend && npm start`

The frontend will automatically use the backend API for IPFS uploads.

## 🚢 Production Deployment

### Backend API

The backend API handles IPFS uploads via Pinata. See `backend/README.md` for detailed documentation.

**Quick Start:**

```bash
cd backend
npm install

# Create .env file with your Pinata credentials
cp env.example .env
# Edit .env and add your PINATA_API_KEY and PINATA_SECRET_KEY

# Start the server
npm start
```

Server will run on `http://localhost:3001`

**API Endpoints:**
- `POST /api/upload-diploma` - Upload diploma files
- `POST /api/upload-metadata` - Upload metadata JSON
- `GET /api/health` - Health check

### Frontend Deployment

#### Option 1: Vercel (Recommended)
```bash
cd front-end/my-dapp
npm run build
# Deploy to Vercel via CLI or web interface
```

#### Option 2: Netlify
```bash
cd front-end/my-dapp
npm run build
# Deploy build folder to Netlify
```

#### Option 3: GitHub Pages
```bash
cd front-end/my-dapp
npm run build
# Deploy build folder to gh-pages branch
```

## 📊 Project Status

### ✅ Completed Features
- [x] EDU Token (ERC20) smart contract
- [x] DiplomaManager (ERC721) smart contract
- [x] Comprehensive smart contract tests
- [x] Deployment scripts for Sepolia
- [x] React frontend with MetaMask integration
- [x] Wallet connection component
- [x] Token approval interface
- [x] Diploma issuance form
- [x] Diploma viewing gallery
- [x] Diploma verification tool
- [x] Modern, responsive UI design
- [x] IPFS integration (basic)

### 🚧 Future Enhancements
- [x] Backend API for IPFS uploads
- [ ] Batch diploma issuance
- [ ] Advanced search and filtering
- [ ] QR code generation for diplomas
- [ ] Mobile app version
- [ ] Multi-language support
- [ ] Email notifications
- [ ] Analytics dashboard

## 🐛 Troubleshooting

### Common Issues

**1. "Transaction failed" Error**
- Ensure you have enough Sepolia ETH for gas
- Check you have sufficient EDU token balance
- Verify you've approved enough tokens

**2. "Wrong Network" Warning**
- Click "Switch to Sepolia" button
- Or manually switch in MetaMask

**3. "MetaMask Not Found"**
- Install MetaMask browser extension
- Refresh the page

**4. Contracts not loading**
- Ensure contracts are deployed
- Check `deployed-addresses.json` exists
- Verify ABIs are copied to frontend

**5. IPFS metadata not loading**
- Check IPFS gateway is accessible
- Verify metadata CID is correct
- Try alternative IPFS gateway

## 📚 Resources

### Documentation
- [Hardhat Documentation](https://hardhat.org/docs)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts)
- [Ethers.js Documentation](https://docs.ethers.org/)
- [React Documentation](https://react.dev/)
- [MetaMask Documentation](https://docs.metamask.io/)

### Tools
- [Sepolia Etherscan](https://sepolia.etherscan.io/)
- [Sepolia Faucets](https://sepoliafaucet.com/)
- [Remix IDE](https://remix.ethereum.org/)
- [IPFS Documentation](https://docs.ipfs.tech/)

## 📄 License

This project is licensed under the MIT License.

## 👥 Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ using Solidity, React, and Ethereum**

