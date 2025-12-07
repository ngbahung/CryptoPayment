# 🔐 Hướng dẫn Test Metadata Encryption

Hướng dẫn chi tiết để kiểm tra xem metadata đã được mã hóa trước khi upload lên IPFS chưa.

## 📋 Mục lục

1. [Kiểm tra cấu hình](#1-kiểm-tra-cấu-hình)
2. [Test 1: Test Encryption Service](#2-test-1-test-encryption-service)
3. [Test 2: Test với IPFS Upload](#3-test-2-test-với-ipfs-upload)
4. [Test 3: Test qua API](#4-test-3-test-qua-api)
5. [Test 4: Test qua Frontend](#5-test-4-test-qua-frontend)
6. [Kiểm tra thủ công](#6-kiểm-tra-thủ-công)
7. [Troubleshooting](#7-troubleshooting)

---

## 1. Kiểm tra cấu hình

Trước khi test, đảm bảo bạn đã cấu hình đúng:

### Backend `.env`:
```env
ENCRYPTION_KEY=your_32_character_key_here
ENABLE_METADATA_ENCRYPTION=true
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_KEY=your_pinata_secret
```

### Frontend `.env` (hoặc `.env.local`):
```env
REACT_APP_ENCRYPTION_KEY=your_32_character_key_here
```

**Lưu ý:** Encryption key phải giống nhau ở cả backend và frontend!

---

## 2. Test 1: Test Encryption Service

Test encryption/decryption service trực tiếp (không cần IPFS):

```bash
cd backend
node test-encryption.js
```

**Kết quả mong đợi:**
```
============================================================
🔐 Testing Metadata Encryption/Decryption
============================================================

✅ Encryption key found (length: 32 characters)

📝 Test 1: Encrypting metadata...
✅ Encryption successful!

📦 Test 2: Checking encrypted data structure...
✅ Data structure is correct for IPFS upload

🔓 Test 3: Decrypting metadata...
✅ Decryption successful!

🔍 Test 4: Verifying data integrity...
✅ Data integrity verified!

🔎 Test 5: Testing isEncrypted function...
  ✅ All tests passed

🔑 Test 6: Testing decryption with wrong key...
✅ Decryption with wrong key correctly failed

============================================================
✅ All tests passed!
============================================================
```

---

## 3. Test 2: Test với IPFS Upload

Test toàn bộ flow bao gồm upload lên IPFS:

```bash
cd backend
node test-ipfs-encryption.js
```

**Kết quả mong đợi:**
```
============================================================
🌐 Testing Metadata Encryption with IPFS Upload
============================================================

📤 Step 1: Uploading metadata to IPFS...
✅ Metadata uploaded to IPFS
   CID: QmXxXxXx...
   IPFS URL: ipfs://QmXxXxXx...

📥 Step 2: Fetching metadata from IPFS...
✅ Metadata fetched from IPFS

🔍 Step 3: Checking if metadata is encrypted...
✅ Metadata is encrypted (encrypted flag detected)

🔓 Step 4: Decrypting metadata...
✅ Decryption successful!

🔍 Step 5: Verifying data integrity...
✅ Data integrity verified!
```

---

## 4. Test 3: Test qua API

### Bước 1: Start backend server

```bash
cd backend
npm start
```

### Bước 2: Upload metadata

```bash
curl -X POST http://localhost:3001/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma",
    "description": "Testing encryption",
    "attributes": [
      {"trait_type": "Recipient", "value": "John Doe"}
    ]
  }'
```

**Response:**
```json
{
  "success": true,
  "cid": "QmXxXxXx...",
  "ipfsUrl": "ipfs://QmXxXxXx...",
  "gatewayUrl": "https://gateway.pinata.cloud/ipfs/QmXxXxXx..."
}
```

### Bước 3: Kiểm tra dữ liệu trên IPFS

Mở browser hoặc dùng curl:

```bash
curl https://gateway.pinata.cloud/ipfs/QmXxXxXx...
```

**Nếu đã mã hóa, bạn sẽ thấy:**
```json
{
  "encrypted": true,
  "data": "aGVsbG8gd29ybGQgdGhpcyBpcyBlbmNyeXB0ZWQgZGF0YQ=="
}
```

**Nếu chưa mã hóa, bạn sẽ thấy:**
```json
{
  "name": "Test Diploma",
  "description": "Testing encryption",
  "attributes": [...]
}
```

---

## 5. Test 4: Test qua Frontend

### Bước 1: Cấu hình frontend

Tạo file `front-end/my-dapp/.env.local`:
```env
REACT_APP_ENCRYPTION_KEY=your_encryption_key_here
```

### Bước 2: Start frontend

```bash
cd front-end/my-dapp
npm start
```

### Bước 3: Issue một diploma

1. Mở browser console (F12)
2. Điều hướng đến trang Issue Diploma
3. Điền thông tin và submit
4. Quan sát console logs

**Logs mong đợi:**
```
🔒 Metadata encrypted before upload
Uploading metadata to IPFS: Test Diploma
✅ Metadata uploaded to IPFS: QmXxXxXx...
```

### Bước 4: Verify diploma

1. Điều hướng đến trang Verify Diploma
2. Nhập diploma ID
3. Quan sát console logs

**Logs mong đợi:**
```
🔓 Decrypting metadata from IPFS...
✅ Metadata decrypted successfully
```

### Bước 5: Kiểm tra Network tab

1. Mở DevTools → Network tab
2. Tìm request đến IPFS gateway (gateway.pinata.cloud)
3. Click vào request → Response tab
4. Kiểm tra response

**Nếu đã mã hóa:**
- Response sẽ là: `{"encrypted": true, "data": "..."}`
- Frontend sẽ tự động decrypt và hiển thị metadata gốc

**Nếu chưa mã hóa:**
- Response sẽ là metadata gốc trực tiếp

---

## 6. Kiểm tra thủ công

### Cách 1: Kiểm tra backend logs

Khi upload metadata, backend sẽ log:

**Nếu encryption enabled:**
```
🔒 Metadata encrypted before upload
✅ Metadata uploaded to IPFS: QmXxXxXx...
```

**Nếu encryption disabled:**
```
ℹ️ Metadata encryption is disabled or key not configured
✅ Metadata uploaded to IPFS: QmXxXxXx...
```

### Cách 2: Kiểm tra Pinata Dashboard

1. Đăng nhập vào [Pinata Dashboard](https://app.pinata.cloud/)
2. Vào mục "Files"
3. Tìm file metadata vừa upload
4. Click vào file để xem nội dung

**Nếu đã mã hóa:**
- Bạn sẽ thấy: `{"encrypted": true, "data": "base64_string"}`

**Nếu chưa mã hóa:**
- Bạn sẽ thấy metadata gốc

### Cách 3: So sánh kích thước

Metadata đã mã hóa thường lớn hơn metadata gốc:
- Metadata gốc: ~500-1000 bytes
- Metadata đã mã hóa: ~800-1500 bytes (tùy thuộc vào nội dung)

---

## 7. Troubleshooting

### ❌ Vấn đề: Metadata không được mã hóa

**Nguyên nhân có thể:**
1. `ENCRYPTION_KEY` chưa được set trong `.env`
2. `ENABLE_METADATA_ENCRYPTION=false`
3. Encryption key quá ngắn hoặc không hợp lệ

**Giải pháp:**
```bash
# Kiểm tra .env file
cat backend/.env | grep ENCRYPTION

# Tạo encryption key mới
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Đảm bảo ENABLE_METADATA_ENCRYPTION=true
```

### ❌ Vấn đề: Decryption failed

**Nguyên nhân có thể:**
1. Encryption key ở frontend khác với backend
2. Metadata cũ chưa được mã hóa (trước khi enable encryption)

**Giải pháp:**
- Đảm bảo `REACT_APP_ENCRYPTION_KEY` trong frontend giống với `ENCRYPTION_KEY` trong backend
- Metadata cũ (chưa mã hóa) sẽ không thể decrypt được

### ❌ Vấn đề: "Encryption key is required"

**Nguyên nhân:**
- `ENCRYPTION_KEY` không được load từ environment

**Giải pháp:**
```bash
# Kiểm tra .env file có tồn tại không
ls -la backend/.env

# Kiểm tra key có được load không
cd backend
node -e "require('dotenv').config(); console.log(process.env.ENCRYPTION_KEY ? 'Key found' : 'Key missing')"
```

### ❌ Vấn đề: Test script không chạy được

**Nguyên nhân:**
- Thiếu dependencies hoặc path không đúng

**Giải pháp:**
```bash
# Đảm bảo đang ở đúng thư mục
cd backend

# Cài đặt dependencies nếu chưa có
npm install

# Chạy test
node test-encryption.js
```

---

## ✅ Checklist

Trước khi deploy production, đảm bảo:

- [ ] `ENCRYPTION_KEY` đã được set (tối thiểu 32 ký tự)
- [ ] `ENABLE_METADATA_ENCRYPTION=true`
- [ ] Test encryption service thành công
- [ ] Test IPFS upload với encryption thành công
- [ ] Test decryption từ IPFS thành công
- [ ] Frontend có `REACT_APP_ENCRYPTION_KEY` giống với backend
- [ ] Encryption key không được commit vào git
- [ ] Production key khác với development key

---

## 📞 Hỗ trợ

Nếu gặp vấn đề, kiểm tra:
1. Backend logs khi upload
2. Frontend console logs khi fetch
3. Network tab trong browser DevTools
4. Pinata dashboard để xem dữ liệu thực tế trên IPFS
