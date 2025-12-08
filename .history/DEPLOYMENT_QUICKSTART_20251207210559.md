# ⚡ Quick Start - Deploy với Encryption

Hướng dẫn nhanh để deploy lên Vercel và Render với metadata encryption.

## 🎯 Tóm tắt các bước

1. **Tạo Encryption Key** (1 lần)
2. **Deploy Backend lên Render** (5 phút)
3. **Deploy Frontend lên Vercel** (5 phút)
4. **Cấu hình CORS** (1 phút)
5. **Test** (2 phút)

---

## 📝 Bước 1: Tạo Encryption Key

```bash
# Chạy lệnh này và lưu key lại
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Lưu key này ở nơi an toàn - bạn sẽ cần cho cả backend và frontend!**

---

## 🖥️ Bước 2: Deploy Backend lên Render

### 2.1. Tạo Web Service

1. Vào [Render Dashboard](https://dashboard.render.com/)
2. Click **"New +"** → **"Web Service"**
3. Connect GitHub repository
4. Chọn repo và branch

### 2.2. Cấu hình

**Settings:**
- **Name:** `diploma-dapp-backend`
- **Environment:** `Node`
- **Build Command:** `cd backend && npm install`
- **Start Command:** `cd backend && npm start`

### 2.3. Environment Variables

Thêm các biến sau trong Render dashboard:

```env
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_KEY=your_pinata_secret_key
ENCRYPTION_KEY=paste_your_encryption_key_here
ENABLE_METADATA_ENCRYPTION=true
PORT=10000
NODE_ENV=production
ALLOWED_ORIGINS=https://your-frontend.vercel.app
MAX_FILE_SIZE=10485760
```

**Lưu ý:** `ALLOWED_ORIGINS` sẽ cập nhật sau khi có frontend URL.

### 2.4. Deploy

1. Click **"Create Web Service"**
2. Đợi deploy xong (2-5 phút)
3. **Lưu lại backend URL** (ví dụ: `https://diploma-dapp-backend.onrender.com`)

---

## 🌐 Bước 3: Deploy Frontend lên Vercel

### 3.1. Tạo Project

1. Vào [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import GitHub repository

### 3.2. Cấu hình

**Settings:**
- **Framework Preset:** `Create React App`
- **Root Directory:** `front-end/my-dapp`
- **Build Command:** `npm run build`
- **Output Directory:** `build`

### 3.3. Environment Variables

Thêm các biến sau trong Vercel dashboard:

```env
REACT_APP_BACKEND_API_URL=https://your-backend-url.onrender.com/api
REACT_APP_ENCRYPTION_KEY=paste_same_encryption_key_here
```

**⚠️ QUAN TRỌNG:** `REACT_APP_ENCRYPTION_KEY` phải **GIỐNG HỆT** với `ENCRYPTION_KEY` trong backend!

### 3.4. Deploy

1. Click **"Deploy"**
2. Đợi deploy xong (2-3 phút)
3. **Lưu lại frontend URL** (ví dụ: `https://diploma-dapp.vercel.app`)

---

## 🔗 Bước 4: Cập nhật CORS

1. Quay lại **Render Dashboard**
2. Vào **Environment** của backend service
3. Cập nhật `ALLOWED_ORIGINS` với frontend URL:
   ```env
   ALLOWED_ORIGINS=https://diploma-dapp.vercel.app
   ```
4. **Restart service** (hoặc đợi auto-restart)

---

## ✅ Bước 5: Test

### Test Backend:
```bash
curl https://your-backend.onrender.com/api/health
```

Kết quả mong đợi:
```json
{"success":true,"message":"API is running","timestamp":"..."}
```

### Test Frontend:

1. Mở frontend URL trên browser
2. Mở **Browser Console** (F12)
3. Thử issue một diploma test
4. Kiểm tra logs:
   - ✅ `🔒 Metadata encrypted before upload`
   - ✅ `✅ Metadata uploaded to IPFS`
   - ✅ `🔓 Decrypting metadata from IPFS...`
   - ✅ `✅ Metadata decrypted successfully`

### Verify Encryption:

1. Issue một diploma
2. Lấy CID từ response
3. Mở: `https://gateway.pinata.cloud/ipfs/{CID}`
4. Response phải có dạng:
   ```json
   {
     "encrypted": true,
     "data": "base64_string..."
   }
   ```

---

## 🔧 Troubleshooting Nhanh

### CORS Error?
- Kiểm tra `ALLOWED_ORIGINS` có đúng frontend URL không
- Không có trailing slash: `https://app.vercel.app` (không phải `https://app.vercel.app/`)
- Restart backend sau khi cập nhật

### Decryption Failed?
- Kiểm tra `REACT_APP_ENCRYPTION_KEY` và `ENCRYPTION_KEY` có giống nhau không
- Copy-paste để tránh lỗi typo
- Redeploy cả hai sau khi sửa

### Metadata không mã hóa?
- Kiểm tra `ENCRYPTION_KEY` đã được set trong Render
- Kiểm tra `ENABLE_METADATA_ENCRYPTION=true`
- Restart backend service

---

## 📋 Checklist

- [ ] Encryption key đã được tạo và lưu an toàn
- [ ] Backend đã deploy thành công trên Render
- [ ] Backend environment variables đã được set
- [ ] Frontend đã deploy thành công trên Vercel
- [ ] Frontend environment variables đã được set
- [ ] Encryption key giống nhau ở cả hai nơi
- [ ] CORS đã được cập nhật với frontend URL
- [ ] Health check endpoint hoạt động
- [ ] Test encryption thành công
- [ ] Test end-to-end flow thành công

---

## 🎉 Hoàn thành!

Bây giờ bạn đã có:
- ✅ Backend chạy trên Render với encryption
- ✅ Frontend chạy trên Vercel với decryption
- ✅ Metadata được mã hóa trước khi upload IPFS
- ✅ Metadata được giải mã khi fetch từ IPFS

**Xem hướng dẫn chi tiết tại:** `DEPLOYMENT_GUIDE.md`
