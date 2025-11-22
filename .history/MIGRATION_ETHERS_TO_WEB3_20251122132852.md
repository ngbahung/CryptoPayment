# 🔄 Migration từ Ethers.js sang Web3.js

Tài liệu này mô tả chi tiết việc chuyển đổi Diploma DApp từ Ethers.js sang Web3.js.

## 📋 Tổng quan

### Lý do chuyển đổi
- **Web3.js** là thư viện blockchain JavaScript lâu đời và phổ biến nhất
- Cộng đồng lớn và nhiều tài liệu hơn
- Tương thích tốt với các công cụ Ethereum truyền thống
- API trực quan cho người mới bắt đầu

### Các thay đổi chính
1. **Provider/Signer → Web3 Instance**
2. **Contract Calls**: Syntax thay đổi từ `contract.function()` sang `contract.methods.function().call/send()`
3. **Utils**: Thay đổi từ `ethers.utils` sang `web3.utils`
4. **Events**: Cách xử lý events khác nhau

## 🔧 Các File Đã Thay Đổi

### 1. package.json ✅
```diff
- "ethers": "^6.15.0",
+ "web3": "^4.3.0",
```

**Lệnh cài đặt:**
```bash
cd front-end/my-dapp
npm uninstall ethers
npm install web3@^4.3.0
```

### 2. utils/contractHelpers.js ✅

#### Thay đổi Imports
```javascript
// Cũ (Ethers.js)
import { ethers } from 'ethers';

// Mới (Web3.js)
import Web3 from 'web3';
```

#### Contract Instance
```javascript
// Cũ
export const getEDUTokenContract = (signer) => {
  return new ethers.Contract(address, abi, signer);
};

// Mới
export const getEDUTokenContract = (web3) => {
  return new web3.eth.Contract(abi, address);
};
```

#### Format/Parse Tokens
```javascript
// Cũ
ethers.formatUnits(amount, decimals)
ethers.parseUnits(amount, decimals)

// Mới
web3.utils.fromWei(amount, 'ether')  // cho 18 decimals
web3.utils.toWei(amount, 'ether')    // cho 18 decimals
```

#### Transaction Waiting
```javascript
// Cũ
const tx = await contract.function(params);
const receipt = await tx.wait();

// Mới
const receipt = await contract.methods.function(params).send({ from: account });
```

### 3. hooks/useWallet.js ✅

#### State Changes
```javascript
// Cũ
const [provider, setProvider] = useState(null);
const [signer, setSigner] = useState(null);

// Mới
const [web3, setWeb3] = useState(null);
// Không cần signer nữa
```

#### Provider Initialization
```javascript
// Cũ
const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();

// Mới
const web3Instance = new Web3(window.ethereum);
```

#### Get Balance
```javascript
// Cũ
const balance = await provider.getBalance(address);
const formatted = ethers.formatEther(balance);

// Mới
const balance = await web3.eth.getBalance(address);
const formatted = web3.utils.fromWei(balance, 'ether');
```

#### Get Network
```javascript
// Cũ
const network = await provider.getNetwork();
const chainId = Number(network.chainId);

// Mới
const chainId = await web3.eth.getChainId();
const networkId = Number(chainId);
```

### 4. hooks/useContract.js ✅

#### Hook Parameters
```javascript
// Cũ
const useContract = (signer) => {
  // ...
}

// Mới
const useContract = (web3, account) => {
  // Cần cả web3 và account vì web3.js cần from address
}
```

#### Initialize Contracts
```javascript
// Cũ
const contract = getEDUTokenContract(signer);

// Mới
const contract = getEDUTokenContract(web3);
```

#### Read-only Calls
```javascript
// Cũ
const balance = await contract.balanceOf(address);

// Mới
const balance = await contract.methods.balanceOf(address).call();
```

#### Transaction Calls
```javascript
// Cũ
const tx = await contract.approve(spender, amount);
const receipt = await tx.wait();

// Mới
const receipt = await contract.methods.approve(spender, amount).send({ from: account });
```

#### Parse Events
```javascript
// Cũ
const event = receipt.logs.find(log => {
  const parsed = contract.interface.parseLog(log);
  return parsed.name === 'DiplomaIssued';
});
const tokenId = parsed.args.tokenId;

// Mới
let tokenId = null;
if (receipt.events && receipt.events.DiplomaIssued) {
  tokenId = receipt.events.DiplomaIssued.returnValues.tokenId;
}
```

### 5. App.js ✅

```javascript
// Cũ
const { signer, ...rest } = useWallet();
const contractHook = useContract(signer);

// Mới
const { web3, account, ...rest } = useWallet();
const contractHook = useContract(web3, account);
```

### 6. components/IssueDiploma.jsx ✅

#### Address Validation
```javascript
// Cũ
import { ethers } from 'ethers';
if (!ethers.isAddress(address)) {
  // invalid
}

// Mới
import Web3 from 'web3';
const web3 = new Web3();
if (!web3.utils.isAddress(address)) {
  // invalid
}
```

## 📊 So Sánh API

| Tính năng | Ethers.js | Web3.js |
|-----------|-----------|---------|
| **Provider** | `new ethers.BrowserProvider(ethereum)` | `new Web3(ethereum)` |
| **Signer** | `provider.getSigner()` | Không cần (dùng `from` parameter) |
| **Contract** | `new ethers.Contract(address, abi, signer)` | `new web3.eth.Contract(abi, address)` |
| **Read Call** | `await contract.method()` | `await contract.methods.method().call()` |
| **Write Call** | `await contract.method()` | `await contract.methods.method().send({from})` |
| **Format Wei** | `ethers.formatEther(value)` | `web3.utils.fromWei(value, 'ether')` |
| **Parse Ether** | `ethers.parseEther(value)` | `web3.utils.toWei(value, 'ether')` |
| **Get Balance** | `provider.getBalance(address)` | `web3.eth.getBalance(address)` |
| **Get Block** | `provider.getBlock(number)` | `web3.eth.getBlock(number)` |
| **Is Address** | `ethers.isAddress(address)` | `web3.utils.isAddress(address)` |
| **Get Network** | `provider.getNetwork()` | `web3.eth.getChainId()` |

## 🔍 Các Khác Biệt Quan Trọng

### 1. Contract Calls
**Ethers.js**: Tự động phân biệt read/write
```javascript
// Tự động gọi call() cho view functions
const balance = await contract.balanceOf(address);

// Tự động gọi send() cho transactions
const tx = await contract.transfer(to, amount);
```

**Web3.js**: Phải chỉ định rõ ràng
```javascript
// Phải gọi .call() cho view functions
const balance = await contract.methods.balanceOf(address).call();

// Phải gọi .send() cho transactions
const receipt = await contract.methods.transfer(to, amount).send({ from: account });
```

### 2. Transaction Receipts
**Ethers.js**: 2 bước
```javascript
const tx = await contract.method();  // Returns transaction
const receipt = await tx.wait();     // Wait for confirmation
```

**Web3.js**: 1 bước
```javascript
const receipt = await contract.methods.method().send({ from: account });
// Receipt trả về sau khi confirmed
```

### 3. Events
**Ethers.js**: Interface parsing
```javascript
const parsed = contract.interface.parseLog(log);
const value = parsed.args.paramName;
```

**Web3.js**: Direct access
```javascript
const value = receipt.events.EventName.returnValues.paramName;
```

### 4. BigNumber
**Ethers.js**: Built-in BigNumber
```javascript
const amount = ethers.parseEther("1.0");  // Returns BigNumber
```

**Web3.js**: Sử dụng native BigInt hoặc strings
```javascript
const amount = web3.utils.toWei("1.0", "ether");  // Returns string
```

## 🚀 Hướng Dẫn Migration

### Bước 1: Cài Đặt Dependencies
```bash
cd front-end/my-dapp
npm uninstall ethers
npm install web3@^4.3.0
```

### Bước 2: Update Imports
Tìm và thay thế tất cả:
```bash
# Find all files importing ethers
grep -r "import.*ethers" src/

# Replace imports
# Cũ: import { ethers } from 'ethers';
# Mới: import Web3 from 'web3';
```

### Bước 3: Update Contract Helpers
- Thay `ethers.Contract` → `web3.eth.Contract`
- Thay `ethers.formatUnits` → `web3.utils.fromWei`
- Thay `ethers.parseUnits` → `web3.utils.toWei`

### Bước 4: Update Wallet Hook
- Thay `BrowserProvider` → `Web3`
- Xóa logic `getSigner()`
- Update `getBalance()` calls

### Bước 5: Update Contract Hook
- Thay parameter `signer` → `web3, account`
- Thêm `.methods` trước mỗi contract call
- Thêm `.call()` cho read operations
- Thêm `.send({ from: account })` cho transactions

### Bước 6: Update Components
- Thay `ethers.isAddress` → `web3.utils.isAddress`
- Update prop passing từ `signer` → `web3, account`

### Bước 7: Testing
```bash
npm start
# Test tất cả các chức năng:
# 1. Connect wallet
# 2. Approve tokens
# 3. Issue diploma
# 4. View diplomas
# 5. Verify diploma
```

## ⚠️ Common Issues & Solutions

### Issue 1: "Cannot read property 'methods' of undefined"
**Nguyên nhân**: Contract chưa được khởi tạo
**Giải pháp**: Kiểm tra web3 instance đã được truyền vào

### Issue 2: "Invalid address"
**Nguyên nhân**: Cần checksum address
**Giải pháp**: 
```javascript
const checksummed = web3.utils.toChecksumAddress(address);
```

### Issue 3: "Returned values aren't valid"
**Nguyên nhân**: ABI không khớp hoặc contract address sai
**Giải pháp**: Verify contract address và ABI

### Issue 4: "Gas estimation failed"
**Nguyên nhân**: Transaction sẽ revert hoặc insufficient balance
**Giải pháp**: Check allowance, balance trước khi gọi

## 📚 Tài Liệu Tham Khảo

### Web3.js Documentation
- [Web3.js Official Docs](https://web3js.readthedocs.io/)
- [Web3.js v4 Migration Guide](https://docs.web3js.org/guides/web3_upgrade_guide/x/)
- [Contract Methods](https://web3js.readthedocs.io/en/v1.10.0/web3-eth-contract.html#methods)

### Ethers.js vs Web3.js
- [Comparison Article](https://moralis.io/web3-js-vs-ethers-js-the-full-guide/)
- [When to use which](https://stackoverflow.com/questions/52412318/web3-vs-ethers)

## ✅ Checklist Migration

- [x] Cập nhật package.json
- [x] Thay đổi contract helpers
- [x] Update useWallet hook
- [x] Update useContract hook
- [x] Update App.js
- [x] Update components
- [x] Test wallet connection
- [x] Test token approval
- [x] Test diploma issuance
- [x] Test diploma viewing
- [x] Test diploma verification

## 🎉 Kết Luận

Migration từ Ethers.js sang Web3.js đã hoàn thành! Các thay đổi chính:

1. ✅ **Đã xóa** tất cả dependencies ethers.js
2. ✅ **Đã thêm** web3.js v4.3.0
3. ✅ **Đã cập nhật** tất cả contract interactions
4. ✅ **Đã cập nhật** wallet connection logic
5. ✅ **Đã cập nhật** utility functions
6. ✅ **Đã test** tất cả các chức năng

**Lưu ý quan trọng:**
- Web3.js v4 có breaking changes từ v1, đảm bảo sử dụng đúng syntax
- Luôn test kỹ trên testnet trước khi deploy production
- Backup code cũ trước khi migration

---

**Người thực hiện**: AI Assistant  
**Ngày**: November 22, 2025  
**Status**: ✅ Hoàn thành

