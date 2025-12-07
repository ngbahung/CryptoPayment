# ⚡ Quick Start: Deploy với Encryption

Hướng dẫn nhanh để deploy với metadata encryption trên Vercel và Render.

## 🎯 Tóm tắt nhanh

1. **Tạo encryption key** (dùng cho cả backend và frontend)
2. **Deploy backend trên Render** - thêm ENCRYPTION_KEY
3. **Deploy frontend trên Vercel** - thêm REACT_APP_ENCRYPTION_KEY
4. **Test và verify**

---

## 📝 Bước 1: Tạo Encryption Key

```bash
# Chọn một trong các cách sau:

# Cách 1: OpenSSL
openssl rand -base64 32

# Cách 2: Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Cách 3: Online (không khuyến khích cho production)
# https://www.random.org/strings/
```

**Lưu key này lại!** Bạn sẽ cần nó cho cả backend và frontend.

---

## 🖥️ Bước 2: Deploy Backend trên Render

### 2.1. Tạo Web Service

1. Đăng nhập: https://render.com
2. New → Web Service
3. Connect repository
4. Cấu hình:
   ```
   Build Command: cd backend && npm install
   Start Command: cd backend && npm start
   ```

### 2.2. Thêm Environment Variables

Vào **Environment** tab, thêm:

| Key | Value | Ghi chú |
|-----|-------|---------|
| `ENCRYPTION_KEY` | `your_key_from_step_1` | Key bạn vừa tạo |
| `ENABLE_METADATA_ENCRYPTION` | `true` | Bật encryption |
| `PINATA_API_KEY` | `your_pinata_key` | Từ Pinata dashboard |
| `PINATA_SECRET_KEY` | `your_pinata_secret` | Từ Pinata dashboard |
| `ALLOWED_ORIGINS` | `https://your-app.vercel.app` | URL frontend (sẽ cập nhật sau) |
| `NODE_ENV` | `production` | Production mode |

### 2.3. Deploy và lấy URL

- Click "Create Web Service"
- Đợi deploy xong
- Copy URL backend (ví dụ: `https://your-backend.onrender.com`)

---

## 🌐 Bước 3: Deploy Frontend trên Vercel

### 3.1. Import Project

1. Đăng nhập: https://vercel.com
2. Add New → Project
3. Chọn repository
4. Cấu hình:
   ```
   Framework Preset: Create React App
   Root Directory: front-end/my-dapp
   Build Command: npm run build
   Output Directory: build
   ```

### 3.2. Thêm Environment Variables

Vào **Settings** → **Environment Variables**, thêm:

| Key | Value | Environments |
|-----|-------|--------------|
| `REACT_APP_ENCRYPTION_KEY` | `your_key_from_step_1` | Production, Preview, Development |
| `REACT_APP_BACKEND_API_URL` | `https://your-backend.onrender.com/api` | Production, Preview, Development |

⚠️ **QUAN TRỌNG:** `REACT_APP_ENCRYPTION_KEY` phải **GIỐNG HỆT** với `ENCRYPTION_KEY` ở backend!

### 3.3. Deploy và lấy URL

- Click "Deploy"
- Đợi deploy xong
- Copy URL frontend (ví dụ: `https://your-app.vercel.app`)

---

## 🔄 Bước 4: Cập nhật CORS

Quay lại Render, cập nhật `ALLOWED_ORIGINS`:

```env
ALLOWED_ORIGINS=https://your-app.vercel.app
```

Redeploy backend để áp dụng thay đổi.

---

## ✅ Bước 5: Test

### Test 1: Backend Health

```bash
curl https://your-backend.onrender.com/api/health
```

### Test 2: Upload Metadata

```bash
curl -X POST https://your-backend.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{"name": "Test", "description": "Test"}'
```

Lấy CID từ response, sau đó check IPFS:
```
https://gateway.pinata.cloud/ipfs/QmXxXxXx...
```

**Nếu thấy `{"encrypted": true, "data": "..."}` → ✅ Đã mã hóa!**

### Test 3: Frontend

1. Mở: `https://your-app.vercel.app`
2. Issue một diploma
3. Mở Console (F12)
4. Tìm: `🔒 Metadata encrypted before upload`
5. Verify diploma vừa tạo
6. Tìm: `🔓 Decrypting metadata from IPFS...`

---

## 🐛 Troubleshooting nhanh

| Vấn đề | Giải pháp |
|--------|-----------|
| Metadata không mã hóa | Kiểm tra `ENCRYPTION_KEY` trên Render |
| Decryption failed | Đảm bảo `REACT_APP_ENCRYPTION_KEY` giống backend |
| CORS error | Cập nhật `ALLOWED_ORIGINS` với frontend URL |
| Backend không start | Kiểm tra logs, đảm bảo có đủ env vars |

---

## 📋 Checklist

- [ ] Đã tạo encryption key
- [ ] Backend deploy thành công trên Render
- [ ] Đã thêm tất cả env vars vào Render
- [ ] Frontend deploy thành công trên Vercel
- [ ] Đã thêm `REACT_APP_ENCRYPTION_KEY` vào Vercel
- [ ] Đã thêm `REACT_APP_BACKEND_API_URL` vào Vercel
- [ ] Đã cập nhật `ALLOWED_ORIGINS` trên Render
- [ ] Test upload metadata thành công
- [ ] Kiểm tra metadata trên IPFS đã được mã hóa
- [ ] Test frontend issue/verify diploma thành công

---

## 📚 Tài liệu chi tiết

Xem file `DEPLOYMENT_ENCRYPTION.md` để biết hướng dẫn chi tiết hơn.

---

## 🔐 Lưu ý bảo mật

- ⚠️ **KHÔNG commit** encryption key vào git
- ⚠️ **Sử dụng key khác** cho production và development
- ⚠️ **Lưu key an toàn** - nếu mất, không thể decrypt metadata cũ
- ⚠️ **Key phải giống nhau** ở backend và frontend
