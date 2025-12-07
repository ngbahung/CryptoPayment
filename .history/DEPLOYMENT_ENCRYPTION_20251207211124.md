# 🚀 Hướng dẫn Deploy với Metadata Encryption

Hướng dẫn chi tiết để cấu hình ENCRYPTION_KEY trên Vercel (Frontend) và Render (Backend).

## 📋 Mục lục

1. [Tổng quan](#1-tổng-quan)
2. [Deploy Backend trên Render](#2-deploy-backend-trên-render)
3. [Deploy Frontend trên Vercel](#3-deploy-frontend-trên-vercel)
4. [Kiểm tra sau khi deploy](#4-kiểm-tra-sau-khi-deploy)
5. [Troubleshooting](#5-troubleshooting)

---

## 1. Tổng quan

### Environment Variables cần cấu hình:

**Backend (Render):**
- `ENCRYPTION_KEY` - Key mã hóa metadata (32+ ký tự)
- `ENABLE_METADATA_ENCRYPTION` - Bật/tắt encryption (mặc định: `true`)
- `PINATA_API_KEY` - Pinata API key
- `PINATA_SECRET_KEY` - Pinata secret key
- `PORT` - Port server (Render tự động set)
- `ALLOWED_ORIGINS` - CORS origins (URL frontend)

**Frontend (Vercel):**
- `REACT_APP_ENCRYPTION_KEY` - Key mã hóa (phải giống với backend)
- `REACT_APP_BACKEND_API_URL` - URL backend API

### ⚠️ Lưu ý quan trọng:

1. **ENCRYPTION_KEY phải giống nhau** ở cả backend và frontend
2. **Không commit** encryption key vào git
3. **Sử dụng key khác nhau** cho production và development
4. **Lưu key an toàn** - nếu mất key, không thể decrypt metadata cũ

---

## 2. Deploy Backend trên Render

### Bước 1: Tạo Encryption Key

Tạo một encryption key mạnh (32+ ký tự):

```bash
# Sử dụng OpenSSL
openssl rand -base64 32

# Hoặc sử dụng Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Lưu key này lại** - bạn sẽ cần nó cho cả backend và frontend!

### Bước 2: Tạo Web Service trên Render

1. **Đăng nhập vào Render:**
   - Truy cập: https://render.com
   - Đăng nhập hoặc tạo tài khoản

2. **Tạo New Web Service:**
   - Click "New" → "Web Service"
   - Connect repository (GitHub/GitLab)
   - Chọn repository của bạn
   - Chọn branch (thường là `main` hoặc `master`)

3. **Cấu hình Build & Start:**
   ```
   Build Command: cd backend && npm install
   Start Command: cd backend && npm start
   ```

### Bước 3: Cấu hình Environment Variables

Trong trang cấu hình service, vào phần **"Environment"** và thêm các biến sau:

#### Required Variables:

```env
# Encryption Configuration
ENCRYPTION_KEY=your_generated_encryption_key_here
ENABLE_METADATA_ENCRYPTION=true

# Pinata Configuration
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key

# Server Configuration
PORT=10000
NODE_ENV=production

# CORS Configuration (thay bằng URL frontend của bạn)
ALLOWED_ORIGINS=https://your-app.vercel.app,https://your-custom-domain.com

# Optional: File Upload Configuration
MAX_FILE_SIZE=10485760
```

#### Cách thêm từng biến:

1. Click "Add Environment Variable"
2. **Key:** `ENCRYPTION_KEY`
3. **Value:** Paste encryption key bạn đã tạo ở Bước 1
4. Click "Save Changes"
5. Lặp lại cho tất cả các biến

### Bước 4: Deploy

1. Click "Create Web Service"
2. Render sẽ tự động build và deploy
3. Đợi deploy hoàn tất (thường mất 2-5 phút)
4. Lấy **URL backend** (ví dụ: `https://your-backend.onrender.com`)

### Bước 5: Kiểm tra Backend

```bash
# Test health endpoint
curl https://your-backend.onrender.com/api/health

# Test encryption (nếu có test endpoint)
curl https://your-backend.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{"name": "Test", "description": "Test"}'
```

**Kiểm tra logs trên Render:**
- Vào "Logs" tab
- Tìm dòng: `🔒 Metadata encrypted before upload` khi upload metadata

---

## 3. Deploy Frontend trên Vercel

### Bước 1: Tạo Project trên Vercel

1. **Đăng nhập vào Vercel:**
   - Truy cập: https://vercel.com
   - Đăng nhập với GitHub/GitLab

2. **Import Project:**
   - Click "Add New" → "Project"
   - Chọn repository của bạn
   - Chọn framework preset: **"Create React App"** hoặc **"Other"**

3. **Cấu hình Build Settings:**
   ```
   Framework Preset: Create React App
   Root Directory: front-end/my-dapp
   Build Command: npm run build
   Output Directory: build
   Install Command: npm install
   ```

### Bước 2: Cấu hình Environment Variables

Trong trang project settings, vào **"Environment Variables"** và thêm:

#### Required Variables:

```env
# Encryption Key (PHẢI GIỐNG với backend)
REACT_APP_ENCRYPTION_KEY=your_generated_encryption_key_here

# Backend API URL
REACT_APP_BACKEND_API_URL=https://your-backend.onrender.com/api
```

#### Cách thêm:

1. Click "Add New"
2. **Name:** `REACT_APP_ENCRYPTION_KEY`
3. **Value:** Paste **CÙNG encryption key** như backend
4. Chọn environments: **Production, Preview, Development** (hoặc chỉ Production)
5. Click "Save"
6. Lặp lại cho `REACT_APP_BACKEND_API_URL`

### Bước 3: Deploy

1. Click "Deploy"
2. Vercel sẽ tự động build và deploy
3. Đợi deploy hoàn tất
4. Lấy **URL frontend** (ví dụ: `https://your-app.vercel.app`)

### Bước 4: Cập nhật Backend CORS

Quay lại Render và cập nhật `ALLOWED_ORIGINS`:

```env
ALLOWED_ORIGINS=https://your-app.vercel.app
```

Sau đó redeploy backend để áp dụng thay đổi.

---

## 4. Kiểm tra sau khi deploy

### Test 1: Kiểm tra Backend Encryption

```bash
# Test upload metadata
curl -X POST https://your-backend.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma",
    "description": "Testing encryption on production",
    "attributes": [
      {"trait_type": "Recipient", "value": "Test User"}
    ]
  }'
```

**Response sẽ có CID:**
```json
{
  "success": true,
  "cid": "QmXxXxXx...",
  "ipfsUrl": "ipfs://QmXxXxXx..."
}
```

### Test 2: Kiểm tra Metadata đã mã hóa

Mở IPFS gateway URL trong browser:
```
https://gateway.pinata.cloud/ipfs/QmXxXxXx...
```

**Nếu đã mã hóa, bạn sẽ thấy:**
```json
{
  "encrypted": true,
  "data": "base64_encrypted_string..."
}
```

**Nếu chưa mã hóa:**
```json
{
  "name": "Test Diploma",
  "description": "..."
}
```

### Test 3: Kiểm tra Frontend Decryption

1. Mở frontend URL: `https://your-app.vercel.app`
2. Mở Browser DevTools (F12) → Console tab
3. Issue một diploma mới
4. Quan sát logs:
   - ✅ `🔒 Metadata encrypted before upload`
   - ✅ `✅ Metadata uploaded to IPFS`
5. Verify diploma vừa tạo
6. Quan sát logs:
   - ✅ `🔓 Decrypting metadata from IPFS...`
   - ✅ `✅ Metadata decrypted successfully`

### Test 4: Kiểm tra Network Tab

1. Mở DevTools → Network tab
2. Issue một diploma
3. Tìm request đến IPFS gateway
4. Click vào request → Response tab
5. Kiểm tra response có format: `{"encrypted": true, "data": "..."}`

---

## 5. Troubleshooting

### ❌ Vấn đề: Metadata không được mã hóa

**Nguyên nhân:**
- `ENCRYPTION_KEY` chưa được set trên Render
- `ENABLE_METADATA_ENCRYPTION=false`

**Giải pháp:**
1. Kiểm tra Environment Variables trên Render:
   - Vào service → "Environment" tab
   - Đảm bảo `ENCRYPTION_KEY` có giá trị
   - Đảm bảo `ENABLE_METADATA_ENCRYPTION=true`
2. Redeploy service sau khi thêm/sửa variables

### ❌ Vấn đề: Decryption failed trên frontend

**Nguyên nhân:**
- `REACT_APP_ENCRYPTION_KEY` trên Vercel khác với backend
- Key chưa được set trên Vercel

**Giải pháp:**
1. Kiểm tra Environment Variables trên Vercel:
   - Vào project → "Settings" → "Environment Variables"
   - Đảm bảo `REACT_APP_ENCRYPTION_KEY` có giá trị
   - Đảm bảo key **giống hệt** với backend
2. Redeploy frontend sau khi thêm/sửa variables

### ❌ Vấn đề: CORS Error

**Nguyên nhân:**
- Frontend URL chưa được thêm vào `ALLOWED_ORIGINS`

**Giải pháp:**
1. Cập nhật `ALLOWED_ORIGINS` trên Render:
   ```env
   ALLOWED_ORIGINS=https://your-app.vercel.app
   ```
2. Redeploy backend

### ❌ Vấn đề: Backend không start được

**Nguyên nhân:**
- Thiếu required environment variables
- Build command sai

**Giải pháp:**
1. Kiểm tra logs trên Render:
   - Vào "Logs" tab
   - Tìm error messages
2. Đảm bảo có đủ variables:
   - `PINATA_API_KEY`
   - `PINATA_SECRET_KEY`
   - `ENCRYPTION_KEY`
3. Kiểm tra build command:
   ```
   Build Command: cd backend && npm install
   Start Command: cd backend && npm start
   ```

### ❌ Vấn đề: Frontend không build được

**Nguyên nhân:**
- Thiếu environment variables
- Build command sai

**Giải pháp:**
1. Kiểm tra build logs trên Vercel
2. Đảm bảo có:
   - `REACT_APP_ENCRYPTION_KEY`
   - `REACT_APP_BACKEND_API_URL`
3. Kiểm tra Root Directory: `front-end/my-dapp`

---

## 📋 Checklist trước khi deploy

### Backend (Render):
- [ ] Đã tạo encryption key (32+ ký tự)
- [ ] Đã thêm `ENCRYPTION_KEY` vào Render
- [ ] Đã thêm `ENABLE_METADATA_ENCRYPTION=true`
- [ ] Đã thêm `PINATA_API_KEY` và `PINATA_SECRET_KEY`
- [ ] Đã cấu hình `ALLOWED_ORIGINS` với frontend URL
- [ ] Backend deploy thành công
- [ ] Test upload metadata thành công
- [ ] Kiểm tra metadata trên IPFS đã được mã hóa

### Frontend (Vercel):
- [ ] Đã thêm `REACT_APP_ENCRYPTION_KEY` (giống backend)
- [ ] Đã thêm `REACT_APP_BACKEND_API_URL`
- [ ] Frontend deploy thành công
- [ ] Test issue diploma thành công
- [ ] Test verify diploma thành công
- [ ] Kiểm tra console logs có encryption/decryption messages

### Security:
- [ ] Encryption key không được commit vào git
- [ ] Production key khác với development key
- [ ] Đã lưu encryption key ở nơi an toàn
- [ ] CORS đã được cấu hình đúng

---

## 🔐 Best Practices

### 1. Quản lý Encryption Key

**Development:**
- Sử dụng key riêng cho local development
- Lưu trong `.env` file (đã có trong `.gitignore`)

**Production:**
- Sử dụng key mạnh, khác với development
- Lưu trong password manager hoặc secret management service
- Không share key qua email/chat

### 2. Rotation Key (Nếu cần)

Nếu cần đổi encryption key:

1. **Tạo key mới**
2. **Cập nhật trên Render và Vercel**
3. **Metadata cũ** sẽ không decrypt được với key mới
4. **Metadata mới** sẽ dùng key mới

⚠️ **Lưu ý:** Metadata cũ sẽ không thể decrypt nếu đổi key!

### 3. Monitoring

Theo dõi logs để đảm bảo encryption hoạt động:

**Render Logs:**
- Tìm: `🔒 Metadata encrypted before upload`
- Nếu không thấy: encryption có thể không hoạt động

**Vercel Logs:**
- Kiểm tra build logs
- Đảm bảo environment variables được load đúng

### 4. Backup

- Backup encryption key ở nơi an toàn
- Document key location cho team
- Có recovery plan nếu mất key

---

## 📞 Hỗ trợ

Nếu gặp vấn đề:

1. Kiểm tra logs trên Render/Vercel
2. Test encryption với test scripts:
   ```bash
   cd backend
   node test-encryption.js
   ```
3. Kiểm tra environment variables đã được set đúng
4. Đảm bảo encryption key giống nhau ở cả backend và frontend

---

## 🎉 Hoàn thành!

Sau khi hoàn thành các bước trên, metadata của bạn sẽ được mã hóa tự động khi upload lên IPFS và giải mã khi fetch từ IPFS trên production environment!
