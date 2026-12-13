# Web học tập Tin học THCS

Next.js 15 + Supabase, triển khai trên Vercel.

## Trạng thái các bước
- [x] Bước 1: khung giao diện, đăng nhập, phân quyền, quản lý lớp (nhập Excel, đặt lại mật khẩu)
- [ ] Bước 2: nộp bài thực hành
- [ ] Bước 3: kiểm tra 15 phút
- [ ] Bước 4: trò chơi ôn tập
- [ ] Bước 5: chatbot
- [ ] Bước 6: kiến thức trọng tâm
- [ ] Bước 7: thống kê, xuất bảng điểm

## Cài đặt lần đầu
1. Tạo project tại https://supabase.com (miễn phí).
2. Vào **SQL Editor**, dán toàn bộ `supabase/schema.sql` rồi chạy.
3. Vào **Authentication → Users → Add user**: tạo tài khoản giáo viên (tick *Auto confirm*), rồi chạy đoạn SQL ở cuối `schema.sql` để gán vai trò giáo viên.
4. Sao chép `.env.example` thành `.env.local`, điền 3 khóa lấy ở **Project Settings → API**.
5. Chạy thử: `npm install` rồi `npm run dev`, mở http://localhost:3000.

## Đưa lên Vercel
1. Đưa thư mục này lên GitHub.
2. Vercel → Add New Project → chọn repo.
3. Thêm 4 biến môi trường như trong `.env.example` (đặc biệt `SUPABASE_SERVICE_ROLE_KEY`, không dùng tiền tố `NEXT_PUBLIC_`).
4. Deploy.

## Đăng nhập
- Học sinh: mã học sinh + mật khẩu (hệ thống tự ghép thành email nội bộ `mã@STUDENT_EMAIL_DOMAIN`, không gửi email thật).
- Giáo viên: email + mật khẩu.
- Lớp của học sinh lấy từ file Excel, nên màn hình đăng nhập không cần chọn lớp.
