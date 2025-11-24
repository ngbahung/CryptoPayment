# 📊 Dữ Liệu Test Theo BPMN

## Bước 1: Phân Phối EDU Tokens (Admin Panel)

Sử dụng các wallet addresses sau để test phân phối token:

### Danh Sách Sinh Viên Test:


1. **Sinh viên 1:** TrinhTrinh test
   - Wallet: `0xd97947A3E5ebBf2736789F6Ab31C7840f362206a`
   - Tên: Nguyễn Thị Trinh
   - Số lượng token cần phân phối: 500 EDU

2. **Sinh viên 2:**
   - Wallet: `0x8ba1f109551bD432803012645Hac136c22C9e7b`
   - Tên: Trần Thị B
   - Số lượng token cần phân phối: 500 EDU

3. **Sinh viên 3:**
   - Wallet: `0x1234567890123456789012345678901234567890`
   - Tên: Lê Văn C
   - Số lượng token cần phân phối: 500 EDU

4. **Sinh viên 4:**
   - Wallet: `0x0987654321098765432109876543210987654321`
   - Tên: Phạm Thị D
   - Số lượng token cần phân phối: 500 EDU

5. **Sinh viên 5:**
   - Wallet: `0xABCDEF1234567890ABCDEF1234567890ABCDEF12`
   - Tên: Hoàng Văn E
   - Số lượng token cần phân phối: 500 EDU

**Lưu ý:** Các địa chỉ trên là ví dụ. Trong thực tế test, bạn cần sử dụng wallet addresses thật từ MetaMask hoặc test wallets.

## Bước 2: CSV Data để Issue Diplomas

File CSV mẫu cho Batch Issue:

recipientAddress,studentName,courseName,institution,diplomaId,issueDate
"0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb","Nguyễn Văn A","Cử nhân Khoa học Máy tính","Đại học Công nghệ","DIPLOMA-2025-001","2025-01-15"
"0x8ba1f109551bD432803012645Hac136c22C9e7b","Trần Thị B","Cử nhân Quản trị Kinh doanh","Đại học Kinh tế","DIPLOMA-2025-002","2025-01-15"
"0x1234567890123456789012345678901234567890","Lê Văn C","Thạc sĩ Công nghệ Thông tin","Học viện Công nghệ","DIPLOMA-2025-003","2025-01-16"
"0x0987654321098765432109876543210987654321","Phạm Thị D","Cử nhân Kỹ thuật Điện","Đại học Bách Khoa","DIPLOMA-2025-004","2025-01-16"
"0xABCDEF1234567890ABCDEF1234567890ABCDEF12","Hoàng Văn E","Cử nhân Tài chính Ngân hàng","Đại học Ngân hàng","DIPLOMA-2025-005","2025-01-17"## Quy Trình Test Theo BPMN:

### ✅ Bước 1: Admin Phân Phối Tokens
1. Vào Admin Panel → Tab "Distribute Tokens"
2. Nhập wallet address của sinh viên 1: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb`
3. Nhập số lượng: `500`
4. Click "Transfer EDU Tokens"
5. Lặp lại cho các sinh viên khác

### ✅ Bước 2: Sinh Viên Approve Tokens
1. Đăng nhập với wallet của sinh viên (ví dụ: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb`)
2. Vào tab "Approve Tokens"
3. Approve ít nhất 200 EDU (đủ cho 2 lần issue với giá 100 EDU/lần)
4. Hoặc approve MAX để không lo thiếu

### ✅ Bước 3: Nhà Trường Issue Diploma
1. Đăng nhập với wallet có ISSUER_ROLE
2. Vào tab "Issue Diploma" hoặc "Batch Issue"
3. Nhập thông tin sinh viên hoặc upload CSV
4. Upload metadata lên IPFS
5. Issue diploma (payment sẽ được trừ từ wallet sinh viên)

Action:
Recipient Address: [Wallet 2 address] (sinh viên)
Student Name: "Nguyễn Văn A"
Course Name: "Cử nhân Khoa học Máy tính"
Institution: "Đại học Công nghệ"
Diploma ID: "DIPLOMA-2025-001"
Issue Date: [chọn ngày]
Click "Issue Diploma"

### ✅ Bước 4: Sinh Viên Xem Văn Bằng
1. Đăng nhập lại với wallet sinh viên
2. Vào tab "My Diplomas"
3. Xem danh sách NFT diplomas đã nhận

### ✅ Bước 5: Xác Minh Văn Bằng
1. Vào tab "Verify"
2. Nhập Token ID của diploma
3. Xem kết quả xác minh