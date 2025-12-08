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

### Production Deployment với Metadata Encryption

Để deploy ứng dụng lên production với metadata encryption:

📚 **Xem hướng dẫn chi tiết:**
- [`DEPLOYMENT_ENCRYPTION.md`](./DEPLOYMENT_ENCRYPTION.md) - Hướng dẫn đầy đủ
- [`DEPLOYMENT_QUICK_START.md`](./DEPLOYMENT_QUICK_START.md) - Quick start guide
- [`DEPLOYMENT_CHECKLIST.md`](./DEPLOYMENT_CHECKLIST.md) - Checklist để theo dõi

**Tóm tắt nhanh:**
1. Tạo encryption key: `openssl rand -base64 32`
2. Deploy backend trên Render - thêm `ENCRYPTION_KEY`
3. Deploy frontend trên Vercel - thêm `REACT_APP_ENCRYPTION_KEY`
4. Cập nhật CORS và test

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

#### Single Diploma Issuance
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

#### Batch Diploma Issuance
- Navigate to "📚 Batch Issue" tab
- Choose input method:
  
  **Option A: CSV Upload**
  1. Download the CSV template
  2. Fill in diploma details for multiple recipients
  3. Upload the CSV file
  4. Review the parsed data
  5. (Optional) Upload a shared diploma template file
  6. Click "Issue X Diplomas"
  7. Confirm transaction in MetaMask
  
  **Option B: Manual Entry**
  1. Click "Add Entry" for each diploma
  2. Fill in details for each diploma
  3. (Optional) Upload a shared diploma template file
  4. Click "Issue X Diplomas"
  5. Confirm transaction in MetaMask

**Benefits of Batch Issuance:**
- ⚡ **Faster**: Issue multiple diplomas in one transaction
- 💰 **Cost-Effective**: Save ~40-60% on gas fees compared to individual transactions
- 📊 **Efficient**: Process entire graduating classes at once

### 5. View Diplomas
- Navigate to "📜 My Diplomas" tab
- See all diplomas you own
- Click on diploma to view details

### 6. Verify a Diploma

#### Manual Verification
- Navigate to "🔍 Verify" tab
- Enter diploma token ID
- Click "Verify Diploma"
- View verification results and diploma details

#### QR Code Verification
- Each diploma card in "📜 My Diplomas" includes a QR code
- Scan the QR code with any smartphone camera or QR reader
- The QR code automatically opens the verification page with the diploma details
- Download the QR code image for printing or sharing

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
- `issueDiploma(address recipient, string metadataURI)` - Issue single diploma NFT (requires payment)
- `batchIssueDiploma(address[] recipients, string[] metadataURIs)` - Issue multiple diplomas in one transaction (requires total payment)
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

## 📚 Batch Diploma Issuance

### Overview

The batch issuance feature allows educational institutions to issue multiple diplomas in a single blockchain transaction, significantly reducing costs and improving efficiency.

### CSV Format

The batch issuance accepts CSV files with the following format:

```csv
recipientAddress,studentName,courseName,institution,diplomaId,issueDate
"0x1234...","John Doe","Computer Science","Tech University","CERT-2025-001","2025-06-15"
"0x5678...","Jane Smith","Business Admin","Business School","CERT-2025-002","2025-06-15"
```

**Required Columns:**
- `recipientAddress` - Valid Ethereum wallet address (0x...)
- `studentName` - Full name of the student
- `courseName` - Course or program name
- `institution` - Name of the educational institution
- `diplomaId` - Unique diploma identifier
- `issueDate` - Date in YYYY-MM-DD format

**CSV Template:**
- Download the template directly from the "📚 Batch Issue" page
- Or find it at: `front-end/my-dapp/public/diploma-batch-template.csv`

### Usage

1. **Prepare Your Data**
   - Collect all diploma recipient information
   - Ensure all wallet addresses are valid
   - Use consistent date format (YYYY-MM-DD)

2. **Upload CSV or Enter Manually**
   - Upload CSV: Automatically parse and validate all entries
   - Manual Entry: Add rows one by one using the UI

3. **Review and Validate**
   - Check for parsing errors
   - Verify recipient addresses
   - Review total cost calculation

4. **Approve Sufficient Tokens**
   - Total cost = (Number of Diplomas) × (Issuance Price)
   - Approve at least this amount before batch issuance

5. **Submit Batch**
   - All diplomas are minted in a single transaction
   - Receive all token IDs upon completion

### Gas Savings

Batch issuance provides significant gas savings:

| Diplomas | Single Issuance Gas | Batch Issuance Gas | Savings |
|----------|--------------------|--------------------|---------|
| 5        | ~1,500,000         | ~900,000          | ~40%    |
| 10       | ~3,000,000         | ~1,600,000        | ~47%    |
| 20       | ~6,000,000         | ~3,000,000        | ~50%    |

*Note: Actual gas costs vary based on network conditions*

### Best Practices

- **Batch Size**: Recommend 10-50 diplomas per batch for optimal gas efficiency
- **Validation**: Always review parsed data before submitting
- **Backup**: Keep CSV files as backup records
- **Testing**: Test with small batches first (2-3 diplomas)

### Troubleshooting

**CSV Parsing Errors:**
- Ensure proper CSV format (comma-separated)
- Use quotes around values containing commas
- Check for empty rows at the end of file
- Verify date format is YYYY-MM-DD

**Transaction Failures:**
- Verify sufficient EDU token balance for total cost
- Ensure allowance is approved for total cost
- Check that all recipient addresses are valid
- Reduce batch size if hitting gas limits

## 📱 QR Code Verification

### Overview

Each diploma NFT includes a QR code that enables quick and easy verification. The QR code encodes a direct link to the verification page, making it simple for anyone to verify diploma authenticity using a smartphone or QR code reader.

### Features

**Automatic Generation**
- QR codes are generated automatically for each diploma
- No additional storage or generation costs
- Always up-to-date with current URL

**Easy Verification**
- Scan with any smartphone camera or QR reader app
- Automatically navigates to verification page
- Pre-fills diploma token ID for instant verification
- No manual data entry required

**Downloadable QR Codes**
- Download QR codes as PNG images
- Print QR codes on physical certificates
- Share QR codes via email or social media
- Embed QR codes in digital documents

### Using QR Codes

**To View QR Code:**
1. Navigate to "📜 My Diplomas"
2. Find your diploma card
3. QR code is displayed at the bottom of each card

**To Download QR Code:**
1. Click the "📥 Download QR Code" button below the QR code
2. Image is saved as `diploma-qr-{tokenId}.png`
3. Use the downloaded image for printing or sharing

**To Verify Using QR Code:**
1. Open your smartphone camera or QR reader app
2. Point camera at the QR code
3. Tap the notification/link that appears
4. Diploma verification page opens automatically
5. Verification results are displayed immediately

### QR Code Format

QR codes encode verification URLs in the following format:
```
http://localhost:3000/#verify?tokenId=123
```

In production:
```
https://yourdomain.com/#verify?tokenId=123
```

### Technical Details

- **Error Correction Level:** Medium (M) - 15% error tolerance
- **Size:** 200x200 pixels (adjustable)
- **Format:** PNG for downloads
- **Library:** qrcode.react v4.1.0
- **Generation:** Client-side, on-the-fly

### Use Cases

**Physical Certificates:**
- Print diploma certificates with embedded QR codes
- Employers can scan to instantly verify credentials
- No need for manual database lookups

**Digital Sharing:**
- Include QR codes in digital resumes/portfolios
- Share via LinkedIn, email, or social media
- Recipients can verify authenticity immediately

**Verification Events:**
- Quick verification at hiring events
- Instant background checks
- Mobile-friendly verification process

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
- [x] Backend API for IPFS uploads
- [x] Batch diploma issuance
- [x] QR code generation for diplomas
- [x] Role-based access control (ADMIN/ISSUER)
- [x] Advanced admin panel

### 🚧 Future Enhancements
- [ ] Advanced search and filtering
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

**6. QR code not generating**
- Ensure qrcode.react package is installed: `npm install qrcode.react`
- Check browser console for errors
- Verify React version compatibility

**7. QR code scan not working**
- Ensure proper lighting when scanning
- Try different QR code reader apps
- Check that URL format is correct
- Verify network is accessible from mobile device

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

