# 🧪 Pre-Deployment Testing Guide

## Mục Đích
Test kỹ backend ở local trước khi deploy lên production để tránh issues.

## ⚙️ Setup Local Environment

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Setup Environment Variables
Copy `env.example` thành `.env`:
```bash
# Windows
copy env.example .env

# Mac/Linux  
cp env.example .env
```

Cập nhật `.env` với thông tin thực:
```env
NODE_ENV=development
PINATA_API_KEY=your_actual_key_here
PINATA_SECRET_KEY=your_actual_secret_here
PORT=3001
ALLOWED_ORIGINS=http://localhost:3000
MAX_FILE_SIZE=10485760
```

### 3. Verify Pinata Connection
Chạy server và kiểm tra logs:
```bash
npm start
```

Bạn sẽ thấy:
```
🔐 Testing Pinata authentication...
✅ Successfully connected to Pinata!
🚀 Diploma DApp IPFS API Server
...
```

Nếu thấy ❌ error, kiểm tra lại Pinata API keys.

## ✅ Test Checklist

### Test 1: Health Check
```bash
# Method 1: Browser
# Mở browser và truy cập:
http://localhost:3001/api/health

# Method 2: curl
curl http://localhost:3001/api/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

✅ Pass if: Status 200 và success = true

---

### Test 2: Root Endpoint
```bash
curl http://localhost:3001/
```

**Expected Response:**
```json
{
  "message": "Diploma DApp - IPFS Upload API",
  "version": "1.0.0",
  "endpoints": {...}
}
```

✅ Pass if: Hiển thị API information

---

### Test 3: Upload Diploma File

#### Tạo test file
```bash
# Tạo một PDF test hoặc sử dụng file PDF có sẵn
echo "Test PDF content" > test-diploma.pdf
```

#### Upload sử dụng curl
```bash
curl -X POST http://localhost:3001/api/upload-diploma \
  -F "file=@test-diploma.pdf"
```

**Expected Response:**
```json
{
  "success": true,
  "cid": "Qm...",
  "fileName": "test-diploma.pdf",
  "fileSize": 123,
  "mimeType": "application/pdf",
  "ipfsUrl": "ipfs://Qm...",
  "gatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm..."
}
```

✅ Pass if:
- Status 200
- success = true  
- Nhận được CID
- File có thể truy cập qua gatewayUrl

#### Verify Upload trên Pinata
1. Vào https://app.pinata.cloud/pinmanager
2. Kiểm tra file vừa upload có trong list
3. Click vào file, verify nội dung đúng

---

### Test 4: Upload Metadata JSON

```bash
curl -X POST http://localhost:3001/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma Certificate",
    "description": "This is a test diploma",
    "image": "ipfs://QmTest123",
    "attributes": [
      {"trait_type": "Student Name", "value": "John Doe"},
      {"trait_type": "Major", "value": "Computer Science"},
      {"trait_type": "Graduation Date", "value": "2024-01-01"},
      {"trait_type": "GPA", "value": "3.75"}
    ]
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "cid": "Qm...",
  "metadata": {...},
  "ipfsUrl": "ipfs://Qm...",
  "gatewayUrl": "https://gateway.pinata.cloud/ipfs/Qm..."
}
```

✅ Pass if:
- Status 200
- success = true
- Metadata được lưu đúng
- Có thể access qua gateway

---

### Test 5: CORS Testing

#### Test với Frontend Local
1. Start frontend dev server (thường là port 3000)
2. Thử upload file từ frontend UI
3. Check browser console - không có CORS error

#### Test với Different Origin (should fail)
```bash
curl -X POST http://localhost:3001/api/upload-metadata \
  -H "Content-Type: application/json" \
  -H "Origin: http://evil-site.com" \
  -d '{"name":"Test"}'
```

✅ Pass if: Request bị reject (CORS error) cho origin không được phép

---

### Test 6: Rate Limiting

Chạy script sau để test rate limit:

```bash
# Gửi nhiều requests liên tục
for i in {1..10}; do
  curl -X GET http://localhost:3001/api/health
  echo " - Request $i"
done
```

✅ Pass if: 
- Requests đầu thành công
- Sau khi vượt limit (100 requests/15 mins), nhận được 429 error

---

### Test 7: File Size Limit

```bash
# Tạo file lớn hơn limit (>10MB)
# Windows PowerShell:
fsutil file createnew large-file.pdf 11000000

# Mac/Linux:
dd if=/dev/zero of=large-file.pdf bs=1M count=11

# Upload file lớn
curl -X POST http://localhost:3001/api/upload-diploma \
  -F "file=@large-file.pdf"
```

**Expected Response:**
```json
{
  "error": "File too large",
  "message": "File size exceeds maximum allowed size"
}
```

✅ Pass if: Request bị reject với error về file size

---

### Test 8: Invalid File Type

```bash
# Tạo file .exe hoặc .txt
echo "Invalid file type" > test.txt

# Upload
curl -X POST http://localhost:3001/api/upload-diploma \
  -F "file=@test.txt"
```

**Expected Response:**
```json
{
  "error": "Invalid file type",
  "message": "Allowed types: application/pdf, image/jpeg, image/jpg, image/png"
}
```

✅ Pass if: Request bị reject với error về file type

---

### Test 9: Missing Required Fields

```bash
# Upload metadata thiếu required fields
curl -X POST http://localhost:3001/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Expected Response:**
```json
{
  "error": "Validation error",
  "message": "Missing required fields"
}
```

✅ Pass if: Request bị reject với validation error

---

### Test 10: Error Handling

```bash
# Test với invalid Pinata keys
# 1. Stop server
# 2. Sửa .env với fake keys
# 3. Start server lại

npm start
```

✅ Pass if: 
- Server log hiển thị error
- Server không crash
- Error message rõ ràng

---

## 📊 Test Summary Checklist

- [ ] ✅ Health check working
- [ ] ✅ Root endpoint returns info
- [ ] ✅ File upload successful  
- [ ] ✅ Metadata upload successful
- [ ] ✅ CORS protection working
- [ ] ✅ Rate limiting working
- [ ] ✅ File size limit enforced
- [ ] ✅ File type validation working
- [ ] ✅ Input validation working
- [ ] ✅ Error handling graceful

## 🚀 Sẵn Sàng Deploy?

Nếu TẤT CẢ tests đều ✅ pass:
- ✅ Backend code stable
- ✅ Pinata integration working
- ✅ Security measures in place
- ✅ Error handling proper

**➡️ Bạn đã sẵn sàng deploy lên Render!**

Xem file `DEPLOY.md` để biết các bước deploy chi tiết.

## 🐛 Nếu Có Test Fail

1. **Kiểm tra logs** - Server logs sẽ cho biết lỗi gì
2. **Verify environment variables** - Đảm bảo .env đúng
3. **Check Pinata keys** - Verify keys còn valid
4. **Review code changes** - Nếu có sửa code gần đây
5. **Ask for help** - Check documentation hoặc support

---

**Tips:**
- 💡 Luôn test local trước khi deploy
- 🔍 Kiểm tra logs kỹ để debug
- 📝 Document mọi issues bạn gặp
- 🔄 Test lại sau mỗi code change
- 🎯 Focus vào tests fail trước

Good luck! 🍀

