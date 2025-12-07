# ✅ Checklist Deploy Backend lên Render

## Trước Khi Deploy

### 1. Chuẩn Bị Tài Khoản & API Keys
- [ ] Đã có tài khoản Pinata (https://app.pinata.cloud/)
- [ ] Đã tạo Pinata API Key và Secret Key
- [ ] Đã có tài khoản Render (https://render.com/)
- [ ] Đã kết nối GitHub với Render

### 2. Code Repository
- [ ] Code đã được push lên GitHub
- [ ] Branch deploy đã được chọn (thường là `main` hoặc `master`)
- [ ] Các file cấu hình đã có:
  - [ ] `package.json` với Node version
  - [ ] `render.yaml` (optional nhưng recommended)
  - [ ] `.gitignore` và `.dockerignore`
  - [ ] `env.example` để tham khảo

## Trong Quá Trình Deploy

### 3. Tạo Web Service trên Render
- [ ] Đã tạo new Web Service
- [ ] Đã chọn đúng repository
- [ ] Đã chọn đúng branch

### 4. Cấu Hình Service
- [ ] **Name**: Đã đặt tên service
- [ ] **Region**: Đã chọn region phù hợp
- [ ] **Root Directory**: `backend` (nếu backend trong subfolder)
- [ ] **Runtime**: Node
- [ ] **Build Command**: `npm install`
- [ ] **Start Command**: `npm start`

### 5. Environment Variables
Đã thêm các biến sau:
- [ ] `NODE_ENV=production`
- [ ] `PINATA_API_KEY=<your-key>`
- [ ] `PINATA_SECRET_KEY=<your-secret>`
- [ ] `PORT=10000`
- [ ] `ALLOWED_ORIGINS=<your-frontend-urls>`
- [ ] `MAX_FILE_SIZE=10485760`

### 6. Cấu Hình Nâng Cao
- [ ] Health Check Path: `/api/health`
- [ ] Auto-Deploy: Enabled (optional)

### 7. Deploy
- [ ] Đã click "Create Web Service"
- [ ] Build đang chạy
- [ ] Theo dõi logs để kiểm tra lỗi

## Sau Khi Deploy

### 8. Kiểm Tra Service
- [ ] Service status: "Live" (màu xanh)
- [ ] Health check: ✅ Passing
- [ ] Không có error trong logs

### 9. Test API Endpoints
- [ ] **Root endpoint** (`/`): Trả về API info
  ```
  curl https://your-service.onrender.com/
  ```
  
- [ ] **Health check** (`/api/health`): Trả về success
  ```
  curl https://your-service.onrender.com/api/health
  ```
  
- [ ] **Upload diploma**: Test upload file (optional)
  ```
  curl -X POST https://your-service.onrender.com/api/upload-diploma \
    -F "file=@test.pdf"
  ```
  
- [ ] **Upload metadata**: Test upload JSON (optional)
  ```
  curl -X POST https://your-service.onrender.com/api/upload-metadata \
    -H "Content-Type: application/json" \
    -d '{"name":"Test","description":"Test"}'
  ```

### 10. Cập Nhật Frontend
- [ ] Đã lấy URL backend từ Render (vd: `https://your-service.onrender.com`)
- [ ] Đã cập nhật API URL trong frontend config
- [ ] Đã test connection từ frontend đến backend
- [ ] CORS working (không có CORS error)

### 11. Monitoring
- [ ] Đã xem qua Metrics tab
- [ ] Đã set up uptime monitoring (optional - UptimeRobot, etc.)
- [ ] Đã bookmark link logs để debug sau này

## Troubleshooting

### Nếu Build Failed
- [ ] Kiểm tra logs để tìm lỗi
- [ ] Verify `package.json` có đúng dependencies
- [ ] Verify Node version compatibility

### Nếu Service Unhealthy
- [ ] Kiểm tra logs runtime
- [ ] Verify Pinata API keys đúng
- [ ] Verify PORT setting
- [ ] Check health endpoint response

### Nếu CORS Error
- [ ] Verify `ALLOWED_ORIGINS` có đúng frontend domain
- [ ] Không có khoảng trắng trong list origins
- [ ] Protocol đúng (http vs https)

## 🎉 Deploy Hoàn Tất!

Nếu tất cả các mục trên đều ✅, backend của bạn đã sẵn sàng production!

**Backend URL**: `https://your-service-name.onrender.com`

### Lưu Lại Thông Tin Quan Trọng:
- [ ] Backend URL: ____________________
- [ ] Render Dashboard: https://dashboard.render.com/
- [ ] Service Logs: [Link to your service logs]
- [ ] Pinata Dashboard: https://app.pinata.cloud/

---

**Tips:**
- 🔄 Render free tier có "sleep" feature - service sẽ sleep sau 15 phút không hoạt động
- 🚀 First request sau khi sleep sẽ mất 30s-1min để wake up
- 💡 Có thể upgrade lên paid plan để tránh sleep
- 📊 Luôn monitor logs thường xuyên trong vài ngày đầu

**Need Help?**
- 📖 Xem file `DEPLOY.md` để biết chi tiết hơn
- 🆘 Check Render documentation: https://render.com/docs
- 💬 Render support: https://render.com/support

