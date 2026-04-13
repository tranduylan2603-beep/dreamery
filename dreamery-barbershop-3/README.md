# Dreamery Barbershop Management System

Hệ thống quản lý Barbershop chuyên nghiệp, nội bộ, không cần đăng nhập.

## Tính năng chính

- **Tổng quan (Dashboard)**: Thống kê doanh thu theo ngày, tháng, quý với biểu đồ sóng (Area Chart) trực quan.
- **Đặt lịch (Bookings)**: Quản lý lịch hẹn của khách hàng, trạng thái xác nhận.
- **Bán hàng (POS)**: Giao diện bán hàng nhanh chóng, tích hợp thanh toán QR Code và in hóa đơn.
- **Kho hàng (Inventory)**: Quản lý sản phẩm, tồn kho và cảnh báo hàng sắp hết.
- **Nhân viên (Staff)**: Quản lý danh sách nhân viên.
- **Cài đặt (Settings)**: Tùy chỉnh thương hiệu (Logo, Tên shop, Màu sắc) và mẫu in hóa đơn.

## Công nghệ sử dụng

- **Frontend**: React 19, Vite, Tailwind CSS 4.
- **Database & Hosting**: Firebase (Firestore).
- **Icons**: Lucide React.
- **Charts**: Recharts.
- **Animations**: Motion (Framer Motion).

## Hướng dẫn cài đặt

### 1. Yêu cầu hệ thống
- Node.js (phiên bản 18 trở lên).
- npm hoặc yarn.

### 2. Cài đặt Dependencies
```bash
npm install
```

### 3. Cấu hình Firebase
Bạn cần tạo một dự án trên [Firebase Console](https://console.firebase.google.com/) và bật dịch vụ **Firestore Database**.

Tạo file `firebase-applet-config.json` ở thư mục gốc với nội dung sau:
```json
{
  "apiKey": "YOUR_API_KEY",
  "authDomain": "YOUR_PROJECT_ID.firebaseapp.com",
  "projectId": "YOUR_PROJECT_ID",
  "storageBucket": "YOUR_PROJECT_ID.appspot.com",
  "messagingSenderId": "YOUR_SENDER_ID",
  "appId": "YOUR_APP_ID",
  "firestoreDatabaseId": "(default)"
}
```

### 4. Cấu hình Firestore Rules
Copy nội dung từ file `firestore.rules` trong dự án này và dán vào phần **Rules** của Firestore trên Firebase Console.

### 5. Chạy ứng dụng ở chế độ phát triển
```bash
npm run dev
```
Ứng dụng sẽ chạy tại: `http://localhost:3000`

### 6. Xây dựng bản sản xuất (Production Build)
```bash
npm run build
```
Các file sau khi build sẽ nằm trong thư mục `dist/`.

## Xuất mã nguồn
Để tải mã nguồn về máy, bạn có thể sử dụng tính năng **Export to ZIP** hoặc **Export to GitHub** trong menu cài đặt của AI Studio.

---
Phát triển bởi Dreamery Team.
