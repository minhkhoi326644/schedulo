# Tempora — Web Xếp Lịch & Thời Khóa Biểu

Ứng dụng web xếp lịch & quản lý thời khóa biểu cá nhân xây dựng với **NestJS + MongoDB (Mongoose)** ở backend và **React + Vite + Tailwind CSS** ở frontend.

## Tính năng chính

- **Tài khoản & Bảo mật**: Đăng ký, đăng nhập (JWT + bcrypt), lưu phiên đăng nhập, phân tách dữ liệu theo từng tài khoản.
- **Thời khóa biểu theo Tuần & Tháng**:
  - Hỗ trợ cả **lịch lặp hàng tuần** (TKB học kỳ) và **sự kiện một ngày** (lịch thi, deadline, họp).
  - Nhấn trực tiếp vào ô trống trên lưới tuần hoặc ngày trên lịch tháng để thêm lịch nhanh.
  - **Kéo thả** thẻ lịch sang thứ/khung giờ khác để dời lịch tức thì.
- **Cảnh báo trùng lịch tự động**: Kiểm tra trùng khung giờ theo thời gian thực khi tạo/sửa/kéo thả, hiển thị chi tiết lịch bị trùng và cho phép điều chỉnh hoặc xác nhận vẫn lưu.
- **Lọc & Tìm kiếm**: Lọc theo phân loại (Học tập, Công việc, Thi cử/Deadline, Cá nhân, Khác), tìm theo tên môn/phòng/giảng viên, xem nhanh lịch hôm nay và thống kê số buổi/giờ trong tuần.

## Cấu trúc thư mục

- `src/` — Backend NestJS (Auth, Users, Schedules) kết nối MongoDB qua Mongoose
- `frontend/` — Frontend React + Vite + Tailwind CSS
- `docker-compose.yml` — Container MongoDB 7 + Mongo Express (quản trị DB tại `http://localhost:8081`)

## Hướng dẫn chạy local

### 1. Khởi chạy MongoDB bằng Docker Compose

```bash
docker compose up -d
```

*(Hoặc nếu dùng MongoDB Atlas / MongoDB cài sẵn, chỉ cần cập nhật `MONGODB_URI` trong file `.env`.)*

### 2. Chạy Backend (NestJS)

```bash
npm install
npm run start:dev
```

- API base URL: `http://localhost:3000/api/v1`
- Tài liệu Swagger: `http://localhost:3000/api/docs`

### 3. Chạy Frontend (React + Vite)

Mở terminal mới:

```bash
cd frontend
npm install
npm run dev
```

- Truy cập ứng dụng tại: `http://localhost:5173`
