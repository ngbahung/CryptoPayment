# 🚀 Hướng dẫn Deploy với Metadata Encryption

Hướng dẫn chi tiết để deploy ứng dụng lên Vercel (Frontend) và Render (Backend) với metadata encryption đã được cấu hình.

## 📋 Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Chuẩn bị](#2-chuẩn-bị)
3. [Deploy Backend lên Render](#3-deploy-backend-lên-render)
4. [Deploy Frontend lên Vercel](#4-deploy-frontend-lên-vercel)
5. [Kiểm tra và Test](#5-kiểm-tra-và-test)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Tổng quan

### Kiến trúc Deployment

```
┌─────────────────┐         ┌─────────────────┐
│   Frontend      │         │    Backend      │
│   (Vercel)      │────────▶│   (Render)      │
│                 │         │                 │
│ - React App     │         │ - Express API   │
│ - Decryption    │         │ - Encryption    │
│ - Web3          │         │ - IPFS Upload   │
└─────────────────┘         └─────────────────┘
                                      │
                                      ▼
                              ┌─────────────────┐
                              │     IPFS        │
                              │   (Pinata)      │
                              │                 │
                              │ Encrypted Data  │
                              └─────────────────┘
```

### Environment Variables cần thiết

**Backend (Render):**
- `ENCRYPTION_KEY` - Encryption key cho metadata
- `ENABLE_METADATA_ENCRYPTION=true`
- `PINATA_API_KEY` - Pinata API key
- `PINATA_SECRET_KEY` - Pinata secret key
- `ALLOWED_ORIGINS` - Frontend URL từ Vercel

**Frontend (Vercel):**
- `REACT_APP_ENCRYPTION_KEY` - Encryption key (phải giống với backend)
- `REACT_APP_BACKEND_API_URL` - Backend URL từ Render

---

## 2. Chuẩn bị

### Bước 1: Tạo Encryption Key

Tạo một encryption key mạnh (tối thiểu 32 ký tự):

```bash
# Sử dụng OpenSSL
openssl rand -base64 32

# Hoặc sử dụng Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Lưu ý quan trọng:**
- ⚠️ **Lưu key này ở nơi an toàn** - bạn sẽ cần nó cho cả backend và frontend
- ⚠️ **Key phải giống nhau** ở cả backend và frontend
- ⚠️ **Nếu mất key, không thể decrypt metadata đã mã hóa**

**Ví dụ output:**
```
K8x9mP2nQ5rT7vW1yZ3aB6cD4eF8gH0jK2lM5nP8qR1sT4uV7wX0yZ3aB6cD
```

### Bước 2: Chuẩn bị Pinata API Keys

1. Đăng nhập vào [Pinata Dashboard](https://app.pinata.cloud/)
2. Vào **API Keys** section
3. Tạo API key mới với permissions:
   - ✅ `pinFileToIPFS`
   - ✅ `pinJSONToIPFS`
4. Copy **API Key** và **API Secret**

---

## 3. Deploy Backend lên Render

### Bước 1: Tạo Render Account

1. Truy cập [Render.com](https://render.com/)
2. Đăng ký/Đăng nhập với GitHub account
3. Kết nối GitHub repository

### Bước 2: Tạo Web Service

1. Trong Render Dashboard, click **New +** → **Web Service**
2. Connect repository của bạn
3. Cấu hình service:

**Basic Settings:**
- **Name:** `diploma-dapp-backend` (hoặc tên bạn muốn)
- **Region:** Chọn region gần nhất
- **Branch:** `main` (hoặc branch bạn muốn deploy)
- **Root Directory:** `backend`
- **Runtime:** `Node`
- **Build Command:** `npm install`
- **Start Command:** `npm start`

### Bước 3: Cấu hình Environment Variables

Trong phần **Environment Variables**, thêm các biến sau:

#### Required Variables:

```env
# Pinata API Credentials
PINATA_API_KEY=your_pinata_api_key_here
PINATA_SECRET_KEY=your_pinata_secret_key_here

# Encryption Configuration
ENCRYPTION_KEY=your_encryption_key_from_step_1
ENABLE_METADATA_ENCRYPTION=true

# Server Configuration
PORT=10000
NODE_ENV=production

# CORS Configuration
# Lưu ý: Sẽ cập nhật sau khi có frontend URL từ Vercel
ALLOWED_ORIGINS=https://your-frontend-app.vercel.app

# File Upload Configuration
MAX_FILE_SIZE=10485760
```

**Cách thêm Environment Variables trên Render:**

1. Scroll xuống phần **Environment Variables**
2. Click **Add Environment Variable**
3. Nhập **Key** và **Value**
4. Click **Save Changes**

**Screenshot hướng dẫn:**
```
┌─────────────────────────────────────┐
│ Environment Variables               │
├─────────────────────────────────────┤
│ Key: PINATA_API_KEY                 │
│ Value: [your_key_here]              │
│ [Add Environment Variable]         │
└─────────────────────────────────────┘
```

### Bước 4: Deploy

1. Click **Create Web Service**
2. Render sẽ tự động:
   - Clone repository
   - Install dependencies
   - Start server
3. Đợi deployment hoàn tất (thường mất 2-5 phút)

### Bước 5: Lấy Backend URL

Sau khi deploy thành công:

1. Render sẽ cung cấp URL: `https://your-backend-name.onrender.com`
2. **Lưu URL này** - bạn sẽ cần nó cho frontend
3. Test backend:
   ```bash
   curl https://your-backend-name.onrender.com/api/health
   ```

**Expected Response:**
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### Bước 6: Cập nhật CORS

Sau khi có frontend URL từ Vercel:

1. Vào Render Dashboard → Your Service → **Environment**
2. Tìm `ALLOWED_ORIGINS`
3. Click **Edit**
4. Cập nhật với frontend URL:
   ```
   https://your-frontend-app.vercel.app
   ```
5. Click **Save Changes**
6. Render sẽ tự động redeploy

---

## 4. Deploy Frontend lên Vercel

### Bước 1: Tạo Vercel Account

1. Truy cập [Vercel.com](https://vercel.com/)
2. Đăng ký/Đăng nhập với GitHub account
3. Kết nối GitHub repository

### Bước 2: Import Project

1. Trong Vercel Dashboard, click **Add New...** → **Project**
2. Import repository của bạn
3. Cấu hình project:

**Project Settings:**
- **Framework Preset:** `Create React App`
- **Root Directory:** `front-end/my-dapp`
- **Build Command:** `npm run build`
- **Output Directory:** `build`
- **Install Command:** `npm install`

### Bước 3: Cấu hình Environment Variables

Trong phần **Environment Variables**, thêm các biến sau:

#### Required Variables:

```env
# Encryption Key (phải giống với backend)
REACT_APP_ENCRYPTION_KEY=your_encryption_key_from_step_1

# Backend API URL (từ Render)
REACT_APP_BACKEND_API_URL=https://your-backend-name.onrender.com/api

# Network Configuration (nếu cần)
REACT_APP_NETWORK=sepolia
```

**Cách thêm Environment Variables trên Vercel:**

1. Trong project settings, scroll xuống **Environment Variables**
2. Click **Add** hoặc **Add New**
3. Nhập:
   - **Key:** `REACT_APP_ENCRYPTION_KEY`
   - **Value:** `your_encryption_key_from_step_1`
   - **Environment:** Chọn `Production`, `Preview`, và `Development`
4. Click **Save**
5. Lặp lại cho các biến khác

**Screenshot hướng dẫn:**
```
┌─────────────────────────────────────┐
│ Environment Variables               │
├─────────────────────────────────────┤
│ Key: REACT_APP_ENCRYPTION_KEY       │
│ Value: [your_key_here]              │
│ Environments: ☑ Production          │
│              ☑ Preview              │
│              ☑ Development          │
│ [Save]                              │
└─────────────────────────────────────┘
```

### Bước 4: Deploy

1. Click **Deploy**
2. Vercel sẽ tự động:
   - Install dependencies
   - Build project
   - Deploy to CDN
3. Đợi deployment hoàn tất (thường mất 2-3 phút)

### Bước 5: Lấy Frontend URL

Sau khi deploy thành công:

1. Vercel sẽ cung cấp URL: `https://your-frontend-app.vercel.app`
2. **Lưu URL này**
3. Test frontend:
   - Mở URL trong browser
   - Kiểm tra console (F12) xem có lỗi không

### Bước 6: Cập nhật Backend CORS

Quay lại Render và cập nhật `ALLOWED_ORIGINS` với frontend URL từ Vercel:

```env
ALLOWED_ORIGINS=https://your-frontend-app.vercel.app
```

---

## 5. Kiểm tra và Test

### Test 1: Kiểm tra Backend Health

```bash
curl https://your-backend-name.onrender.com/api/health
```

**Expected:**
```json
{
  "success": true,
  "message": "API is running"
}
```

### Test 2: Kiểm tra Encryption trên Backend

```bash
# Test upload metadata (sẽ được mã hóa)
curl -X POST https://your-backend-name.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma",
    "description": "Testing encryption",
    "attributes": []
  }'
```

**Kiểm tra response:**
- Response sẽ có `cid` (IPFS CID)
- Lấy CID và check trên IPFS gateway

### Test 3: Kiểm tra IPFS Encryption

1. Lấy CID từ test trên
2. Mở: `https://gateway.pinata.cloud/ipfs/YOUR_CID`
3. **Nếu đã mã hóa**, bạn sẽ thấy:
   ```json
   {
     "encrypted": true,
     "data": "base64_encrypted_string..."
   }
   ```
4. **Nếu chưa mã hóa**, bạn sẽ thấy metadata gốc

### Test 4: Test Frontend

1. Mở frontend URL: `https://your-frontend-app.vercel.app`
2. Mở Browser DevTools (F12)
3. Vào tab **Console**
4. Thử issue một diploma
5. **Kiểm tra logs:**
   - Tìm: `🔒 Metadata encrypted before upload`
   - Tìm: `🔓 Decrypting metadata from IPFS...`
   - Tìm: `✅ Metadata decrypted successfully`

### Test 5: Test End-to-End

1. **Issue một diploma** qua frontend
2. **Lấy metadata URI** từ blockchain
3. **Fetch metadata** từ IPFS
4. **Verify** metadata được decrypt đúng

---

## 6. Troubleshooting

### ❌ Vấn đề: Backend không start được

**Lỗi:** `ENCRYPTION_KEY is required`

**Giải pháp:**
1. Kiểm tra Environment Variables trên Render
2. Đảm bảo `ENCRYPTION_KEY` đã được set
3. Kiểm tra không có khoảng trắng thừa
4. Redeploy service

### ❌ Vấn đề: CORS Error

**Lỗi:** `Access to fetch at '...' from origin '...' has been blocked by CORS policy`

**Giải pháp:**
1. Kiểm tra `ALLOWED_ORIGINS` trên Render
2. Đảm bảo frontend URL đã được thêm vào
3. Format đúng: `https://your-frontend-app.vercel.app` (không có trailing slash)
4. Redeploy backend

### ❌ Vấn đề: Metadata không được mã hóa

**Triệu chứng:** Metadata trên IPFS là plain text

**Giải pháp:**
1. Kiểm tra `ENABLE_METADATA_ENCRYPTION=true` trên Render
2. Kiểm tra `ENCRYPTION_KEY` đã được set
3. Kiểm tra backend logs trên Render:
   - Tìm: `🔒 Metadata encrypted before upload`
   - Nếu không thấy, encryption không hoạt động
4. Redeploy backend

### ❌ Vấn đề: Frontend không decrypt được

**Lỗi:** `Decryption failed` hoặc `Encryption key is required`

**Giải pháp:**
1. Kiểm tra `REACT_APP_ENCRYPTION_KEY` trên Vercel
2. Đảm bảo key giống với backend
3. Kiểm tra key không có khoảng trắng thừa
4. Rebuild và redeploy frontend

### ❌ Vấn đề: Environment Variables không được load

**Triệu chứng:** Variables undefined trong code

**Giải pháp:**

**Frontend (Vercel):**
- Đảm bảo variables bắt đầu với `REACT_APP_`
- Rebuild project sau khi thêm variables
- Clear browser cache

**Backend (Render):**
- Đảm bảo variables được set trong Environment tab
- Redeploy service sau khi thêm variables
- Kiểm tra logs để xem variables có được load không

### ❌ Vấn đề: Pinata Authentication Failed

**Lỗi:** `Pinata authentication failed`

**Giải pháp:**
1. Kiểm tra `PINATA_API_KEY` và `PINATA_SECRET_KEY` trên Render
2. Đảm bảo keys đúng và còn hiệu lực
3. Kiểm tra permissions trên Pinata dashboard
4. Redeploy backend

### ❌ Vấn đề: Build Failed trên Vercel

**Lỗi:** Build errors

**Giải pháp:**
1. Kiểm tra build logs trên Vercel
2. Đảm bảo `Root Directory` đúng: `front-end/my-dapp`
3. Kiểm tra `package.json` có scripts đúng không
4. Test build local trước:
   ```bash
   cd front-end/my-dapp
   npm run build
   ```

---

## ✅ Checklist Deployment

Trước khi go-live, đảm bảo:

### Backend (Render)
- [ ] `ENCRYPTION_KEY` đã được set (tối thiểu 32 ký tự)
- [ ] `ENABLE_METADATA_ENCRYPTION=true`
- [ ] `PINATA_API_KEY` và `PINATA_SECRET_KEY` đã được set
- [ ] `ALLOWED_ORIGINS` chứa frontend URL từ Vercel
- [ ] Backend health check thành công
- [ ] Test upload metadata và verify encryption

### Frontend (Vercel)
- [ ] `REACT_APP_ENCRYPTION_KEY` đã được set (giống với backend)
- [ ] `REACT_APP_BACKEND_API_URL` trỏ đến Render backend
- [ ] Build thành công
- [ ] Frontend có thể connect đến backend
- [ ] Test issue diploma và verify decryption

### Security
- [ ] Encryption keys không được commit vào git
- [ ] Production keys khác với development keys
- [ ] CORS chỉ cho phép frontend domain
- [ ] Rate limiting đã được enable

---

## 📞 Hỗ trợ

Nếu gặp vấn đề:

1. **Kiểm tra logs:**
   - Render: Service → Logs
   - Vercel: Project → Deployments → View Function Logs

2. **Kiểm tra Environment Variables:**
   - Render: Service → Environment
   - Vercel: Project → Settings → Environment Variables

3. **Test local trước:**
   - Đảm bảo code hoạt động local trước khi deploy

---

## 🔗 Links hữu ích

- [Render Documentation](https://render.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Pinata Documentation](https://docs.pinata.cloud/)
- [Backend README](./backend/README.md)
- [Test Encryption Guide](./backend/TEST_ENCRYPTION.md)
