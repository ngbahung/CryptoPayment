# ✅ Deployment Checklist - Metadata Encryption

Checklist để đảm bảo deployment thành công với metadata encryption.

## 🔑 Pre-Deployment

### Encryption Key
- [ ] Đã tạo encryption key (tối thiểu 32 ký tự)
- [ ] Key đã được lưu ở nơi an toàn
- [ ] Key chưa được commit vào git
- [ ] Production key khác với development key

### Pinata Setup
- [ ] Đã tạo Pinata account
- [ ] Đã tạo API key với permissions:
  - [ ] `pinFileToIPFS`
  - [ ] `pinJSONToIPFS`
- [ ] Đã copy API Key và Secret Key

---

## 🖥️ Backend Deployment (Render)

### Repository Setup
- [ ] Repository đã được push lên GitHub
- [ ] Code đã được test local
- [ ] `.env` file không được commit

### Render Service Configuration
- [ ] Đã tạo Web Service trên Render
- [ ] Root Directory: `backend`
- [ ] Build Command: `npm install`
- [ ] Start Command: `npm start`
- [ ] Runtime: Node

### Environment Variables (Render)
- [ ] `PINATA_API_KEY` = `your_pinata_key`
- [ ] `PINATA_SECRET_KEY` = `your_pinata_secret`
- [ ] `ENCRYPTION_KEY` = `your_encryption_key`
- [ ] `ENABLE_METADATA_ENCRYPTION` = `true`
- [ ] `PORT` = `10000`
- [ ] `NODE_ENV` = `production`
- [ ] `ALLOWED_ORIGINS` = `https://your-frontend-app.vercel.app` (sẽ cập nhật sau)

### Deployment
- [ ] Service đã được deploy thành công
- [ ] Backend URL đã được lưu: `https://your-backend-name.onrender.com`
- [ ] Health check thành công: `curl https://your-backend-name.onrender.com/api/health`

### Testing
- [ ] Test upload metadata thành công
- [ ] Verify metadata được mã hóa trên IPFS
- [ ] Check backend logs có `🔒 Metadata encrypted before upload`

---

## 🌐 Frontend Deployment (Vercel)

### Repository Setup
- [ ] Repository đã được push lên GitHub
- [ ] Code đã được test local
- [ ] Build thành công local: `npm run build`

### Vercel Project Configuration
- [ ] Đã import project trên Vercel
- [ ] Root Directory: `front-end/my-dapp`
- [ ] Framework Preset: `Create React App`
- [ ] Build Command: `npm run build`
- [ ] Output Directory: `build`

### Environment Variables (Vercel)
- [ ] `REACT_APP_ENCRYPTION_KEY` = `your_encryption_key` (giống với backend)
- [ ] `REACT_APP_BACKEND_API_URL` = `https://your-backend-name.onrender.com/api`
- [ ] Variables được set cho: Production, Preview, Development

### Deployment
- [ ] Project đã được deploy thành công
- [ ] Frontend URL đã được lưu: `https://your-frontend-app.vercel.app`
- [ ] Build không có errors

### Testing
- [ ] Frontend có thể load được
- [ ] Console không có errors
- [ ] Frontend có thể connect đến backend
- [ ] Test issue diploma thành công

---

## 🔄 Post-Deployment

### CORS Configuration
- [ ] Đã cập nhật `ALLOWED_ORIGINS` trên Render với frontend URL
- [ ] Backend đã được redeploy sau khi cập nhật CORS
- [ ] Test CORS: Frontend có thể gọi backend API

### End-to-End Testing
- [ ] Test issue diploma qua frontend
- [ ] Verify metadata được upload lên IPFS
- [ ] Verify metadata được mã hóa (check IPFS gateway)
- [ ] Verify metadata được decrypt khi fetch
- [ ] Verify diploma hiển thị đúng trên frontend

### Security Check
- [ ] Encryption keys không được expose trong code
- [ ] CORS chỉ cho phép frontend domain
- [ ] Rate limiting đã được enable
- [ ] Production keys khác với development keys

---

## 📊 Verification Steps

### 1. Backend Health
```bash
curl https://your-backend-name.onrender.com/api/health
```
**Expected:** `{"success": true, "message": "API is running"}`

### 2. Test Encryption
```bash
curl -X POST https://your-backend-name.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{"name": "Test", "description": "Test"}'
```
**Expected:** Response có `cid` (IPFS CID)

### 3. Verify IPFS Encryption
1. Lấy CID từ test trên
2. Mở: `https://gateway.pinata.cloud/ipfs/YOUR_CID`
3. **Expected:** `{"encrypted": true, "data": "..."}`

### 4. Frontend Console
1. Mở frontend URL
2. Open DevTools (F12) → Console
3. Issue một diploma
4. **Expected logs:**
   - `🔒 Metadata encrypted before upload`
   - `🔓 Decrypting metadata from IPFS...`
   - `✅ Metadata decrypted successfully`

---

## 🐛 Troubleshooting Checklist

Nếu có vấn đề, kiểm tra:

### Backend Issues
- [ ] Environment variables đã được set đúng trên Render
- [ ] Backend logs không có errors
- [ ] Pinata authentication thành công
- [ ] Encryption key đã được set

### Frontend Issues
- [ ] Environment variables đã được set đúng trên Vercel
- [ ] Variables bắt đầu với `REACT_APP_`
- [ ] Frontend đã được rebuild sau khi thêm variables
- [ ] Browser cache đã được clear

### CORS Issues
- [ ] `ALLOWED_ORIGINS` chứa frontend URL
- [ ] URL không có trailing slash
- [ ] Backend đã được redeploy sau khi cập nhật CORS

### Encryption Issues
- [ ] `ENCRYPTION_KEY` trên backend đã được set
- [ ] `REACT_APP_ENCRYPTION_KEY` trên frontend giống với backend
- [ ] `ENABLE_METADATA_ENCRYPTION=true` trên backend
- [ ] Backend logs có `🔒 Metadata encrypted before upload`

---

## 📝 Notes

**Encryption Key:**
- Key phải giống nhau ở backend và frontend
- Key tối thiểu 32 ký tự
- Nếu mất key, không thể decrypt metadata đã mã hóa

**URLs:**
- Backend: `https://your-backend-name.onrender.com`
- Frontend: `https://your-frontend-app.vercel.app`
- API: `https://your-backend-name.onrender.com/api`

**Important:**
- ⚠️ Không commit `.env` files
- ⚠️ Không share encryption keys
- ⚠️ Sử dụng keys khác nhau cho dev và production

---

## ✅ Final Checklist

Trước khi go-live:

- [ ] Tất cả tests đã pass
- [ ] Encryption hoạt động đúng
- [ ] CORS được cấu hình đúng
- [ ] Security best practices đã được follow
- [ ] Documentation đã được cập nhật
- [ ] Team đã được thông báo về deployment

---

**Deployment Date:** _______________

**Deployed By:** _______________

**Backend URL:** _______________

**Frontend URL:** _______________

**Encryption Key Location:** _______________ (secure location)
