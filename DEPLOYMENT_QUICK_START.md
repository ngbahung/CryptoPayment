# ⚡ Quick Start - Deploy với Encryption

Hướng dẫn nhanh để deploy với metadata encryption.

## 🎯 Tóm tắt nhanh

1. **Tạo encryption key:** `openssl rand -base64 32`
2. **Deploy Backend (Render):** Thêm `ENCRYPTION_KEY` và Pinata keys
3. **Deploy Frontend (Vercel):** Thêm `REACT_APP_ENCRYPTION_KEY` và backend URL
4. **Cập nhật CORS:** Thêm frontend URL vào backend

---

## 📝 Step-by-Step

### 1. Tạo Encryption Key

```bash
openssl rand -base64 32
```

**Lưu key này** - bạn sẽ dùng cho cả backend và frontend!

---

### 2. Deploy Backend lên Render

#### A. Tạo Web Service
1. [Render Dashboard](https://dashboard.render.com/) → **New +** → **Web Service**
2. Connect repository
3. Cấu hình:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`

#### B. Thêm Environment Variables

Thêm các biến sau trong **Environment Variables**:

```env
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_KEY=your_pinata_secret
ENCRYPTION_KEY=your_encryption_key_from_step_1
ENABLE_METADATA_ENCRYPTION=true
PORT=10000
ALLOWED_ORIGINS=https://your-frontend-app.vercel.app
```

**Lưu ý:** `ALLOWED_ORIGINS` sẽ cập nhật sau khi có frontend URL.

#### C. Deploy và lấy URL

- Render sẽ cung cấp: `https://your-backend-name.onrender.com`
- **Lưu URL này** cho bước tiếp theo

---

### 3. Deploy Frontend lên Vercel

#### A. Import Project
1. [Vercel Dashboard](https://vercel.com/dashboard) → **Add New...** → **Project**
2. Import repository
3. Cấu hình:
   - **Root Directory:** `front-end/my-dapp`
   - **Framework:** Create React App

#### B. Thêm Environment Variables

Thêm các biến sau trong **Environment Variables**:

```env
REACT_APP_ENCRYPTION_KEY=your_encryption_key_from_step_1
REACT_APP_BACKEND_API_URL=https://your-backend-name.onrender.com/api
```

**Quan trọng:** `REACT_APP_ENCRYPTION_KEY` phải **giống hệt** với `ENCRYPTION_KEY` ở backend!

#### C. Deploy và lấy URL

- Vercel sẽ cung cấp: `https://your-frontend-app.vercel.app`
- **Lưu URL này**

---

### 4. Cập nhật CORS trên Render

1. Quay lại Render Dashboard
2. Vào service → **Environment**
3. Tìm `ALLOWED_ORIGINS`
4. Cập nhật: `https://your-frontend-app.vercel.app`
5. Save → Render sẽ tự động redeploy

---

### 5. Test

#### Test Backend:
```bash
curl https://your-backend-name.onrender.com/api/health
```

#### Test Frontend:
1. Mở `https://your-frontend-app.vercel.app`
2. Mở DevTools (F12) → Console
3. Issue một diploma
4. Kiểm tra logs:
   - ✅ `🔒 Metadata encrypted before upload`
   - ✅ `🔓 Decrypting metadata from IPFS...`

#### Test Encryption:
1. Upload metadata qua API
2. Lấy CID từ response
3. Mở: `https://gateway.pinata.cloud/ipfs/YOUR_CID`
4. **Nếu thấy** `{"encrypted": true, "data": "..."}` → ✅ **Thành công!**

---

## ⚠️ Lưu ý quan trọng

1. **Encryption key phải giống nhau** ở backend và frontend
2. **Không commit keys vào git**
3. **Production key khác với development key**
4. **Nếu mất key, không thể decrypt metadata đã mã hóa**

---

## 🆘 Troubleshooting nhanh

| Vấn đề | Giải pháp |
|--------|-----------|
| CORS error | Cập nhật `ALLOWED_ORIGINS` với frontend URL |
| Decryption failed | Kiểm tra `REACT_APP_ENCRYPTION_KEY` giống với backend |
| Metadata không mã hóa | Kiểm tra `ENABLE_METADATA_ENCRYPTION=true` |
| Build failed | Kiểm tra Root Directory đúng |

---

## 📚 Xem thêm

- [Hướng dẫn chi tiết](./DEPLOYMENT_ENCRYPTION.md)
- [Test Encryption](./backend/TEST_ENCRYPTION.md)
- [Backend README](./backend/README.md)
