# 🚀 Hướng dẫn Deploy với Metadata Encryption

Hướng dẫn chi tiết để deploy ứng dụng lên **Vercel** (Frontend) và **Render** (Backend) với tính năng metadata encryption.

## 📋 Mục lục

1. [Chuẩn bị](#1-chuẩn-bị)
2. [Deploy Backend lên Render](#2-deploy-backend-lên-render)
3. [Deploy Frontend lên Vercel](#3-deploy-frontend-lên-vercel)
4. [Cấu hình Environment Variables](#4-cấu-hình-environment-variables)
5. [Kiểm tra sau khi deploy](#5-kiểm-tra-sau-khi-deploy)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Chuẩn bị

### 1.1. Tạo Encryption Key

Trước khi deploy, tạo một encryption key mạnh cho production:

```bash
# Sử dụng Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Hoặc sử dụng OpenSSL
openssl rand -base64 32
```

**Lưu ý quan trọng:**
- ⚠️ **Lưu key này ở nơi an toàn** - bạn sẽ cần nó cho cả backend và frontend
- ⚠️ **Không commit key vào git**
- ⚠️ **Sử dụng key khác cho production và development**

### 1.2. Chuẩn bị Pinata API Keys

Đảm bảo bạn đã có:
- `PINATA_API_KEY`
- `PINATA_SECRET_KEY`

---

## 2. Deploy Backend lên Render

### Bước 1: Tạo Service mới trên Render

1. Đăng nhập vào [Render Dashboard](https://dashboard.render.com/)
2. Click **"New +"** → Chọn **"Web Service"**
3. Kết nối repository GitHub của bạn
4. Chọn repository và branch

### Bước 2: Cấu hình Build Settings

**Name:** `diploma-dapp-backend` (hoặc tên bạn muốn)

**Environment:** `Node`

**Build Command:**
```bash
cd backend && npm install
```

**Start Command:**
```bash
cd backend && npm start
```

**Root Directory:** (để trống hoặc `backend` nếu repo có nhiều services)

### Bước 3: Cấu hình Environment Variables

Trong phần **"Environment Variables"**, thêm các biến sau:

#### Required Variables:

```env
# Pinata API Credentials
PINATA_API_KEY=your_pinata_api_key_here
PINATA_SECRET_KEY=your_pinata_secret_key_here

# Encryption Configuration
ENCRYPTION_KEY=your_production_encryption_key_here
ENABLE_METADATA_ENCRYPTION=true

# Server Configuration
PORT=10000
NODE_ENV=production

# CORS - Frontend URL (sẽ cập nhật sau khi deploy frontend)
ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app

# File Upload Configuration
MAX_FILE_SIZE=10485760
```

**Lưu ý:**
- `PORT=10000` là port mặc định của Render
- `ALLOWED_ORIGINS` sẽ được cập nhật sau khi có URL frontend
- `ENCRYPTION_KEY` phải giống với key trong frontend

### Bước 4: Deploy

1. Click **"Create Web Service"**
2. Render sẽ tự động build và deploy
3. Đợi quá trình hoàn tất (thường mất 2-5 phút)
4. Lưu lại **URL backend** (ví dụ: `https://diploma-dapp-backend.onrender.com`)

### Bước 5: Kiểm tra Backend

Sau khi deploy xong, test backend:

```bash
# Health check
curl https://your-backend-url.onrender.com/api/health

# Kết quả mong đợi:
# {"success":true,"message":"API is running","timestamp":"..."}
```

---

## 3. Deploy Frontend lên Vercel

### Bước 1: Cài đặt Vercel CLI (nếu chưa có)

```bash
npm install -g vercel
```

### Bước 2: Deploy qua Vercel Dashboard

1. Đăng nhập vào [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import repository GitHub của bạn
4. Chọn repository

### Bước 3: Cấu hình Project Settings

**Framework Preset:** `Create React App`

**Root Directory:** `front-end/my-dapp`

**Build Command:**
```bash
npm run build
```

**Output Directory:** `build`

**Install Command:**
```bash
npm install
```

### Bước 4: Cấu hình Environment Variables

Trong phần **"Environment Variables"**, thêm các biến sau:

#### Required Variables:

```env
# Backend API URL (URL của Render backend)
REACT_APP_BACKEND_API_URL=https://your-backend-url.onrender.com/api

# Encryption Key (PHẢI GIỐNG với backend)
REACT_APP_ENCRYPTION_KEY=your_production_encryption_key_here
```

**Lưu ý quan trọng:**
- ⚠️ `REACT_PTION_KEY` phải **giống hệt** với `ENCRYPTION_KEY` trong backend
- ⚠️ Thêm vào cả **Production**, **Preview**, và **Development** environments

### Bước 5: Deploy

1. Click **"Deploy"**
2. Vercel sẽ tự động build và deploy
3. Đợi quá trình hoàn tất
4. Lưu lại **URL frontend** (ví dụ: `https://your-app.vercel.app`)

### Bước 6: Cập nhật CORS trong Backend

Sau khi có URL frontend, quay lại Render và cập nhật:

```env
ALLOWED_ORIGINS=https://your-app.vercel.app
```

Sau đó restart service trên Render.

---

## 4. Cấu hình Environment Variables - Tóm tắt

### Backend (Render) - Environment Variables:

| Variable | Value | Mô tả |
|----------|-------|-------|
| `PINATA_API_KEY` | `your_pinata_key` | Pinata API Key |
| `PINATA_SECRET_KEY` | `your_pinata_secret` | Pinata Secret Key |
| `ENCRYPTION_KEY` | `your_32_char_key` | **Encryption key (QUAN TRỌNG)** |
| `ENABLE_METADATA_ENCRYPTION` | `true` | Enable encryption |
| `PORT` | `10000` | Port (Render default) |
| `NODE_ENV` | `production` | Environment |
| `ALLOWED_ORIGINS` | `https://your-app.vercel.app` | Frontend URL |
| `MAX_FILE_SIZE` | `10485760` | Max file size (10MB) |

### Frontend (Vercel) - Environment Variables:

| Variable | Value | Mô tả |
|----------|-------|-------|
| `REACT_APP_BACKEND_API_URL` | `https://your-backend.onrender.com/api` | Backend API URL |
| `REACT_APP_ENCRYPTION_KEY` | `your_32_char_key` | **Encryption key (PHẢI GIỐNG backend)** |

---

## 5. Kiểm tra sau khi deploy

### 5.1. Test Backend

```bash
# 1. Health check
curl https://your-backend.onrender.com/api/health

# 2. Test encryption (nếu có test endpoint)
# Hoặc test qua frontend
```

### 5.2. Test Frontend

1. Mở URL frontend trên browser
2. Mở **Browser Console** (F12)
3. Thử issue một diploma test
4. Kiểm tra logs:
   - ✅ `🔒 Metadata encrypted before upload`
   - ✅ `✅ Metadata uploaded to IPFS`
   - ✅ `🔓 Decrypting metadata from IPFS...`
   - ✅ `✅ Metadata decrypted successfully`

### 5.3. Verify Encryption

1. Issue một diploma qua frontend
2. Lấy CID từ response
3. Mở IPFS gateway: `https://gateway.pinata.cloud/ipfs/{CID}`
4. Kiểm tra response phải có dạng:
   ```json
   {
     "encrypted": true,
     "data": "base64_encrypted_string..."
   }
   ```

### 5.4. Test End-to-End

1. **Issue Diploma:**
   - Điền thông tin diploma
   - Upload file (nếu có)
   - Submit
   - Kiểm tra console logs

2. **Verify Diploma:**
   - Nhập diploma ID
   - Kiểm tra metadata hiển thị đúng
   - Kiểm tra console logs có decrypt thành công

---

## 6. Troubleshooting

### ❌ Vấn đề: Backend không start được

**Nguyên nhân:**
- Thiếu environment variables
- Port không đúng

**Giải pháp:**
1. Kiểm tra logs trên Render dashboard
2. Đảm bảo tất cả required variables đã được set
3. Kiểm tra `PORT=10000` (Render default)

### ❌ Vấn đề: CORS Error

**Lỗi:**
```
Access to fetch at '...' from origin '...' has been blocked by CORS policy
```

**Giải pháp:**
1. Kiểm tra `ALLOWED_ORIGINS` trong backend có đúng frontend URL không
2. Đảm bảo không có trailing slash: `https://your-app.vercel.app` (không phải `https://your-app.vercel.app/`)
3. Restart backend service sau khi cập nhật

### ❌ Vấn đề: Metadata không được mã hóa

**Nguyên nhân:**
- `ENCRYPTION_KEY` chưa được set
- `ENABLE_METADATA_ENCRYPTION=false`

**Giải pháp:**
1. Kiểm tra environment variables trên Render
2. Đảm bảo `ENCRYPTION_KEY` đã được set
3. Đảm bảo `ENABLE_METADATA_ENCRYPTION=true`
4. Restart service

### ❌ Vấn đề: Decryption failed

**Lỗi:**
```
Decryption failed: ...
```

**Nguyên nhân:**
- Encryption key ở frontend khác với backend

**Giải pháp:**
1. Kiểm tra `REACT_APP_ENCRYPTION_KEY` trên Vercel
2. Kiểm tra `ENCRYPTION_KEY` trên Render
3. Đảm bảo chúng **giống hệt nhau** (copy-paste để tránh lỗi)
4. Redeploy cả frontend và backend sau khi sửa

### ❌ Vấn đề: Backend timeout

**Lỗi:**
```
Request timeout
```

**Giải phảp:**
- Render free tier có thể bị sleep sau 15 phút không hoạt động
- Cân nhắc upgrade lên paid plan hoặc sử dụng service khác
- Hoặc setup health check ping để giữ service alive

### ❌ Vấn đề: Build failed trên Vercel

**Nguyên nhân:**
- Thiếu dependencies
- Build command không đúng

**Giải pháp:**
1. Kiểm tra build logs trên Vercel
2. Đảm bảo `Root Directory` là `front-end/my-dapp`
3. Đảm bảo `Build Command` là `npm run build`

---

## 7. Best Practices

### 7.1. Security

- ✅ **Không commit** `.env` files vào git
- ✅ Sử dụng **key khác nhau** cho development và production
- ✅ **Rotate encryption keys** định kỳ (nếu cần)
- ✅ Sử dụng **Vercel/Render secrets** thay vì hardcode

### 7.2. Monitoring

- Monitor backend logs trên Render dashboard
- Monitor frontend logs trên Vercel dashboard
- Setup error tracking (Sentry, etc.) nếu cần

### 7.3. Performance

- Enable caching trên Vercel
- Optimize images và assets
- Monitor API response times

---

## 8. Checklist trước khi deploy Production

- [ ] Encryption key đã được tạo và lưu an toàn
- [ ] Backend environment variables đã được set đầy đủ
- [ ] Frontend environment variables đã được set đầy đủ
- [ ] `ENCRYPTION_KEY` giống nhau ở cả backend và frontend
- [ ] `ALLOWED_ORIGINS` đã được cập nhật với frontend URL
- [ ] Test encryption thành công trên production
- [ ] Test end-to-end flow thành công
- [ ] CORS đã được cấu hình đúng
- [ ] Health check endpoint hoạt động
- [ ] IPFS upload/download hoạt động
- [ ] Metadata encryption/decryption hoạt động

---

## 9. Quick Reference

### Backend URL Format:
```
https://your-service-name.onrender.com
```

### Frontend URL Format:
```
https://your-project-name.vercel.app
```

### API Endpoints:
- Health: `GET /api/health`
- Upload File: `POST /api/upload-diploma`
- Upload Metadata: `POST /api/upload-metadata`

### Environment Variables Template:

**Backend (.env):**
```env
PINATA_API_KEY=
PINATA_SECRET_KEY=
ENCRYPTION_KEY=
ENABLE_METADATA_ENCRYPTION=true
PORT=10000
NODE_ENV=production
ALLOWED_ORIGINS=
MAX_FILE_SIZE=10485760
```

**Frontend (.env.local):**
```env
REACT_APP_BACKEND_API_URL=
REACT_APP_ENCRYPTION_KEY=
```

---

## 📞 Hỗ trợ

Nếu gặp vấn đề:
1. Kiểm tra logs trên Render/Vercel dashboard
2. Test local trước khi deploy
3. Kiểm tra environment variables
4. Verify encryption key giống nhau ở cả hai nơi

---

**Chúc bạn deploy thành công! 🎉**
