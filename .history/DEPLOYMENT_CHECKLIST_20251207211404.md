# ✅ Deployment Checklist - Metadata Encryption

Checklist để đảm bảo encryption được cấu hình đúng khi deploy.

## 🔑 Bước 1: Tạo Encryption Key

- [ ] Đã tạo encryption key (32+ ký tự)
- [ ] Đã lưu key ở nơi an toàn
- [ ] Key chưa được commit vào git

**Command để tạo key:**
```bash
openssl rand -base64 32
# HOẶC
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Key của tôi:** `_________________________________________________`

---

## 🖥️ Bước 2: Backend trên Render

### Cấu hình Service
- [ ] Đã tạo Web Service trên Render
- [ ] Đã connect repository
- [ ] Build Command: `cd backend && npm install`
- [ ] Start Command: `cd backend && npm start`

### Environment Variables
- [ ] `ENCRYPTION_KEY` = `[key từ bước 1]`
- [ ] `ENABLE_METADATA_ENCRYPTION` = `true`
- [ ] `PINATA_API_KEY` = `[từ Pinata dashboard]`
- [ ] `PINATA_SECRET_KEY` = `[từ Pinata dashboard]`
- [ ] `NODE_ENV` = `production`
- [ ] `ALLOWED_ORIGINS` = `https://[frontend-url].vercel.app` (sẽ cập nhật sau)

### Deploy
- [ ] Backend deploy thành công
- [ ] Backend URL: `https://________________________________.onrender.com`
- [ ] Test health endpoint thành công
- [ ] Kiểm tra logs có encryption messages

---

## 🌐 Bước 3: Frontend trên Vercel

### Cấu hình Project
- [ ] Đã import project vào Vercel
- [ ] Framework Preset: `Create React App`
- [ ] Root Directory: `front-end/my-dapp`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `build`

### Environment Variables
- [ ] `REACT_APP_ENCRYPTION_KEY` = `[CÙNG KEY như backend]`
- [ ] `REACT_APP_BACKEND_API_URL` = `https://[backend-url].onrender.com/api`

### Deploy
- [ ] Frontend deploy thành công
- [ ] Frontend URL: `https://________________________________.vercel.app`

---

## 🔄 Bước 4: Cập nhật CORS

- [ ] Đã cập nhật `ALLOWED_ORIGINS` trên Render với frontend URL
- [ ] Đã redeploy backend sau khi cập nhật CORS

---

## ✅ Bước 5: Testing

### Backend Tests
- [ ] Test health endpoint: `curl https://[backend-url]/api/health`
- [ ] Test upload metadata: `curl -X POST https://[backend-url]/api/upload-metadata ...`
- [ ] Kiểm tra metadata trên IPFS có `{"encrypted": true, "data": "..."}`

### Frontend Tests
- [ ] Mở frontend URL trong browser
- [ ] Test issue diploma mới
- [ ] Kiểm tra console có: `🔒 Metadata encrypted before upload`
- [ ] Test verify diploma
- [ ] Kiểm tra console có: `🔓 Decrypting metadata from IPFS...`
- [ ] Kiểm tra Network tab - IPFS response có encrypted format

---

## 🔐 Security Checklist

- [ ] Encryption key không được commit vào git
- [ ] Production key khác với development key
- [ ] Key đã được lưu ở nơi an toàn (password manager, etc.)
- [ ] Team members biết cách truy cập key (nếu cần)
- [ ] CORS đã được cấu hình đúng (chỉ cho phép frontend domain)

---

## 📝 Thông tin Deployment

**Backend:**
- URL: `https://________________________________.onrender.com`
- Service Name: `________________________________`
- Encryption Key: `[đã lưu ở nơi an toàn]`

**Frontend:**
- URL: `https://________________________________.vercel.app`
- Project Name: `________________________________`
- Encryption Key: `[giống backend]`

**Pinata:**
- API Key: `[đã lưu ở nơi an toàn]`
- Secret Key: `[đã lưu ở nơi an toàn]`

---

## 🐛 Troubleshooting Notes

Ghi chú các vấn đề đã gặp và cách giải quyết:

```
[Ghi chú của bạn ở đây]
```

---

## 📅 Deployment Date

- **Date:** `____/____/____`
- **Deployed by:** `________________`
- **Environment:** `Production`

---

## ✅ Final Verification

- [ ] Tất cả tests đã pass
- [ ] Metadata được mã hóa khi upload
- [ ] Metadata được giải mã khi fetch
- [ ] Không có lỗi trong console/logs
- [ ] CORS hoạt động đúng
- [ ] Production environment hoạt động ổn định

---

## 📞 Support

Nếu gặp vấn đề, tham khảo:
- `DEPLOYMENT_ENCRYPTION.md` - Hướng dẫn chi tiết
- `DEPLOYMENT_QUICK_START.md` - Quick start guide
- `TEST_ENCRYPTION.md` - Hướng dẫn test encryption

---

**🎉 Hoàn thành! Metadata encryption đã được cấu hình thành công!**
