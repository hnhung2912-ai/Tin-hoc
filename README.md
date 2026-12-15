# Web học tập Tin học THCS

Next.js 15 + Supabase, triển khai trên Vercel.

## Trạng thái các bước
- [x] Bước 1: khung giao diện, đăng nhập, phân quyền, quản lý lớp (nhập Excel, đặt lại mật khẩu)
- [x] Bước 2: giao bài, nộp bài thực hành, chấm bài, sửa bài đã giao
- [x] Bước 3: ngân hàng câu hỏi, kiểm tra 15 phút (đếm ngược, trộn câu, tự chấm, xuất Excel)
- [x] Bước 4: trò chơi ôn tập (trắc nghiệm tính giờ, ghép cặp, sắp xếp, ô chữ, bảng xếp hạng)
- [x] Bước 5: chatbot (AI hoặc tra cứu bài học miễn phí, nhật ký cho giáo viên)
- [x] Bước 6: kiến thức trọng tâm (bài học, file đính kèm, câu hỏi nhanh, tạo câu hỏi bằng AI)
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

## Cập nhật cơ sở dữ liệu (chạy lần lượt trong Supabase → SQL Editor)
1. `supabase/schema.sql` (bước 1)
2. `supabase/step2.sql` (bước 2: bài tập, bài nộp, kho file)
3. `supabase/step6.sql` (bước 6: bài học, file đính kèm)
4. `supabase/step6b.sql` (câu hỏi nhanh)
5. `supabase/step3-4-5.sql` (ngân hàng câu hỏi, kiểm tra, trò chơi, chatbot)

## Biến môi trường trên Vercel
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (khóa `sb_publishable_...`, loại Config)
- `SUPABASE_SERVICE_ROLE_KEY` (khóa `sb_secret_...`, loại Secret, tuyệt đối không đặt tiền tố NEXT_PUBLIC_)
- `STUDENT_EMAIL_DOMAIN`
- Tùy chọn: `ANTHROPIC_API_KEY` (nút AI tự tạo câu hỏi; không có thì dùng cách dán từ Claude chat)
- Tùy chọn cho chatbot: `CHAT_MODEL` (mặc định `claude-haiku-5-5`), `CHAT_DAILY_LIMIT` (số câu hỏi tối đa mỗi người trong 24 giờ, mặc định 40). Không có `ANTHROPIC_API_KEY` thì chatbot tự chuyển sang chế độ tra cứu bài học (miễn phí).
