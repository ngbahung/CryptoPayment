# 🚀 Hướng Dẫn Deploy Backend lên Render

## 📋 Chuẩn Bị Trước Khi Deploy

### 1. Tài Khoản Pinata
- Đăng ký tài khoản tại: https://app.pinata.cloud/
- Tạo API keys tại: https://app.pinata.cloud/keys
- Lưu lại `API Key` và `API Secret` để sử dụng trong bước tiếp theo

### 2. Tài Khoản Render
- Đăng ký tài khoản miễn phí tại: https://render.com/
- Kết nối tài khoản GitHub của bạn với Render

### 3. Push Code lên GitHub
```bash
# Nếu chưa có repository
git init
git add .
git commit -m "Prepare for deployment"
git remote add origin <your-github-repo-url>
git push -u origin main

# Nếu đã có repository
git add .
git commit -m "Optimize for Render deployment"
git push
```

## 🎯 Các Bước Deploy trên Render

### Bước 1: Tạo Web Service Mới
1. Đăng nhập vào [Render Dashboard](https://dashboard.render.com/)
2. Nhấn **"New +"** → Chọn **"Web Service"**
3. Kết nối repository GitHub của bạn
4. Chọn repository chứa project này

### Bước 2: Cấu Hình Service

#### Basic Settings:
- **Name**: `diploma-dapp-backend` (hoặc tên bạn muốn)
- **Region**: Chọn region gần bạn nhất (Singapore cho châu Á)
- **Branch**: `main` (hoặc branch bạn muốn deploy)
- **Root Directory**: `backend` (nếu backend nằm trong thư mục con)

#### Build & Deploy Settings:
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `npm start`

#### Instance Type:
- **Plan**: `Free` (hoặc chọn paid plan nếu cần)

### Bước 3: Thiết Lập Environment Variables
Trong phần **Environment**, thêm các biến sau:

```
NODE_ENV=production
PINATA_API_KEY=<your-pinata-api-key>
PINATA_SECRET_KEY=<your-pinata-secret-key>
PORT=10000
ALLOWED_ORIGINS=https://your-frontend-domain.com,http://localhost:3000
MAX_FILE_SIZE=10485760
```

**Lưu ý quan trọng:**
- ⚠️ Thay thế `<your-pinata-api-key>` và `<your-pinata-secret-key>` bằng API keys thực của bạn
- ⚠️ Cập nhật `ALLOWED_ORIGINS` với domain frontend thực tế của bạn
- ⚠️ Nếu deploy nhiều origins, phân cách bằng dấu phẩy (không có khoảng trắng)

### Bước 4: Cấu Hình Nâng Cao (Optional)

#### Health Check:
- **Health Check Path**: `/api/health`
- Render sẽ tự động kiểm tra endpoint này để đảm bảo service đang chạy

#### Auto Deploy:
- Bật **Auto-Deploy** để tự động deploy khi có code mới được push lên branch

### Bước 5: Deploy!
1. Nhấn **"Create Web Service"**
2. Render sẽ bắt đầu build và deploy ứng dụng
3. Theo dõi logs để đảm bảo mọi thứ chạy đúng

## ✅ Kiểm Tra Sau Khi Deploy

### 1. Kiểm tra Health Check
Sau khi deploy thành công, truy cập:
```
https://your-service-name.onrender.com/api/health
```

Bạn sẽ thấy response:
```json
{
  "success": true,
  "message": "API is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 2. Kiểm tra Root Endpoint
```
https://your-service-name.onrender.com/
```

Sẽ hiển thị thông tin API:
```json
{
  "message": "Diploma DApp - IPFS Upload API",
  "version": "1.0.0",
  "endpoints": {
    "health": "/api/health",
    "uploadDiploma": "POST /api/upload-diploma",
    "uploadMetadata": "POST /api/upload-metadata"
  }
}
```

### 3. Test Upload Endpoint
Sử dụng Postman hoặc curl để test:

```bash
# Test upload diploma
curl -X POST https://your-service-name.onrender.com/api/upload-diploma \
  -F "file=@/path/to/your/diploma.pdf"

# Test upload metadata
curl -X POST https://your-service-name.onrender.com/api/upload-metadata \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diploma",
    "description": "Test Description",
    "studentName": "John Doe",
    "graduationDate": "2024-01-01"
  }'
```

## 🔧 Cập Nhật Frontend để Sử Dụng Backend Production

Sau khi deploy backend thành công, cập nhật URL API trong frontend:

```javascript
// Trong file config của frontend
const API_URL = process.env.REACT_APP_API_URL || 'https://your-service-name.onrender.com';
```

Hoặc cập nhật trực tiếp trong file `.env` của frontend:
```
REACT_APP_API_URL=https://your-service-name.onrender.com
```

## 📊 Monitoring & Logs

### Xem Logs
1. Vào Render Dashboard
2. Chọn service của bạn
3. Vào tab **Logs** để xem real-time logs

### Metrics
- Vào tab **Metrics** để xem:
  - CPU usage
  - Memory usage
  - Request counts
  - Response times

## 🐛 Troubleshooting

### Lỗi "Build Failed"
- Kiểm tra `package.json` có đúng dependencies không
- Xem logs để tìm lỗi cụ thể
- Đảm bảo Node version trong `engines` field phù hợp

### Lỗi "Service Unhealthy"
- Kiểm tra health check endpoint: `/api/health`
- Xem logs để tìm lỗi runtime
- Đảm bảo PORT được set đúng (Render dùng `PORT=10000`)

### Lỗi "CORS"
- Kiểm tra `ALLOWED_ORIGINS` trong environment variables
- Đảm bảo frontend domain được thêm vào list
- Format: `https://domain1.com,https://domain2.com` (không có khoảng trắng)

### Lỗi "Failed to authenticate with Pinata"
- Kiểm tra `PINATA_API_KEY` và `PINATA_SECRET_KEY` đã được set đúng
- Verify API keys tại: https://app.pinata.cloud/keys
- Đảm bảo keys không có khoảng trắng thừa

### Lỗi "File Upload Failed"
- Kiểm tra `MAX_FILE_SIZE` setting
- Render free tier có giới hạn memory
- Xem logs để tìm lỗi cụ thể

## 💰 Free Tier Limitations

Render Free Tier có một số giới hạn:
- **Sleep after 15 minutes**: Service sẽ sleep nếu không có request
- **Cold start**: Request đầu tiên sau khi sleep sẽ chậm (30s-1min)
- **750 hours/month**: Free tier có 750 giờ hoạt động miễn phí/tháng
- **Memory**: 512MB RAM
- **Bandwidth**: Giới hạn bandwidth

**Giải pháp**:
- Upgrade lên paid plan để tránh sleep
- Hoặc sử dụng uptime monitoring service (như UptimeRobot) để ping service định kỳ

## 🔒 Best Practices cho Production

### Security
- ✅ Không commit file `.env` vào git
- ✅ Sử dụng environment variables cho secrets
- ✅ Bật CORS với danh sách origins cụ thể
- ✅ Giới hạn file size và rate limiting
- ✅ Validate tất cả inputs

### Performance
- ✅ Sử dụng CDN cho static assets
- ✅ Enable compression (gzip)
- ✅ Monitor memory usage
- ✅ Optimize file upload size

### Monitoring
- ✅ Set up error tracking (Sentry, LogRocket, etc.)
- ✅ Monitor uptime (UptimeRobot, Pingdom, etc.)
- ✅ Regularly check logs
- ✅ Set up alerts cho errors

## 📚 Tài Liệu Tham Khảo

- [Render Documentation](https://render.com/docs)
- [Pinata Documentation](https://docs.pinata.cloud/)
- [Express.js Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

## 🆘 Support

Nếu gặp vấn đề:
1. Kiểm tra logs trên Render Dashboard
2. Xem lại các environment variables
3. Tham khảo Troubleshooting section ở trên
4. Liên hệ support của Render: https://render.com/support

---

**Chúc bạn deploy thành công! 🎉**

