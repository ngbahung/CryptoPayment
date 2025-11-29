# Hướng Dẫn Deploy Frontend Lên Vercel (Miễn Phí)

Tài liệu này hướng dẫn cách triển khai (deploy) ứng dụng React Frontend lên Vercel miễn phí.

## 1. Chuẩn Bị

Đảm bảo bạn đã hoàn thành các bước sau:

1.  **Code đã được push lên GitHub**: Repo `CryptoPayment` của bạn đã có code mới nhất.
2.  **Backend đã được deploy**: Bạn đã có URL của backend (ví dụ: `https://diploma-backend.onrender.com`).
3.  **Tài khoản Vercel**: Đăng ký tại [vercel.com](https://vercel.com/) bằng tài khoản GitHub.

## 2. Deploy lên Vercel

1.  **Tạo Dự Án Mới**:
    *   Truy cập Dashboard Vercel.
    *   Bấm **Add New...** -> **Project**.
    *   Trong danh sách **Import Git Repository**, tìm repo `CryptoPayment` và bấm **Import**.

2.  **Cấu Hình Project**:
    *   **Project Name**: Đặt tên tùy ý (ví dụ: `diploma-frontend`).
    *   **Framework Preset**: Chọn `Create React App` (Vercel thường tự nhận diện).
    *   **Root Directory**:
        *   Bấm **Edit**.
        *   Chọn thư mục `front-end/my-dapp`.
        *   Đây là bước **QUAN TRỌNG NHẤT** vì code frontend nằm trong thư mục con.

3.  **Cấu Hình Biến Môi Trường (Environment Variables)**:
    *   Mở phần **Environment Variables**.
    *   Thêm các biến sau:
        *   **Key**: `REACT_APP_BACKEND_API_URL`
        *   **Value**: URL Backend của bạn + `/api` (Ví dụ: `https://diploma-backend.onrender.com/api`).
        *   *Lưu ý: Không có dấu `/` ở cuối cùng, nhưng phải có `/api`.*

4.  **Triển Khai**:
    *   Bấm nút **Deploy**.
    *   Chờ khoảng 1-2 phút để Vercel build và deploy.

## 3. Kiểm Tra Sau Khi Deploy

Sau khi deploy thành công, Vercel sẽ cung cấp cho bạn một domain (ví dụ: `https://diploma-frontend.vercel.app`).

1.  **Cập Nhật CORS ở Backend**:
    *   Quay lại nơi bạn deploy Backend (ví dụ Render).
    *   Cập nhật biến môi trường `ALLOWED_ORIGINS` của Backend.
    *   Thêm domain frontend mới vào (ví dụ: `https://diploma-frontend.vercel.app`).
    *   Restart Backend.

2.  **Kiểm Tra Kết Nối**:
    *   Truy cập website frontend vừa deploy.
    *   Thử tính năng upload file hoặc kết nối ví để đảm bảo frontend gọi được API backend mà không bị lỗi CORS.

## 4. Troubleshooting (Xử Lý Lỗi)

*   **Lỗi 404 Not Found khi gọi API**:
    *   Kiểm tra lại biến `REACT_APP_BACKEND_API_URL` trên Vercel.
    *   Đảm bảo đuôi URL là `/api` (ví dụ `.../api` chứ không phải `.../`).

*   **Lỗi CORS (Network Error)**:
    *   Kiểm tra lại `ALLOWED_ORIGINS` bên phía Backend.
    *   Đảm bảo bạn đã điền đúng domain của Frontend (không có dấu `/` ở cuối).

*   **Lỗi Build trên Vercel**:
    *   Xem log build trên Vercel.
    *   Thường do sai `Root Directory` hoặc lỗi cú pháp trong code.

