import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const SECTIONS = [
  { href: "/quan-tri/lop-hoc", icon: "👥", title: "Lớp học và học sinh", text: "Nhập danh sách từ Excel, đặt lại mật khẩu" },
  { href: "/quan-tri/bai-tap", icon: "📤", title: "Giao bài và chấm bài", text: "Giao bài thực hành, chấm điểm, tải bài cả lớp" },
  { href: "/quan-tri/kien-thuc", icon: "📚", title: "Kiến thức trọng tâm", text: "Soạn bài, đính kèm tài liệu, câu hỏi nhanh" },
  { href: "/quan-tri/bai-giang", icon: "🖥️", title: "Bài giảng điện tử", text: "Đăng bài giảng HTML tương tác, xem phiếu của học sinh" },
  { href: "/quan-tri/ngan-hang", icon: "🗂️", title: "Ngân hàng câu hỏi", text: "Thêm tay hoặc nhập từ Excel" },
  { href: "/quan-tri/kiem-tra", icon: "⏱️", title: "Kiểm tra 15 phút", text: "Tạo đề, xem điểm, xuất bảng điểm" },
  { href: "/quan-tri/tro-choi", icon: "🎮", title: "Trò chơi ôn tập", text: "Ghép cặp, sắp xếp, ô chữ, trắc nghiệm tính giờ" },
  { href: "/quan-tri/chatbot", icon: "🤖", title: "Nhật ký chatbot", text: "Xem học sinh đã hỏi trợ lý những gì" },
];

export default async function AdminHome() {
  const me = await requireTeacher();
  const supabase = await createClient();
  const [{ count: classCount }, { count: studentCount }] = await Promise.all([
    supabase.from("classes").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Trang quản trị</h1>
      <p className="mt-1 text-slate-600">Xin chào {me.full_name}. Hiện có {classCount ?? 0} lớp và {studentCount ?? 0} học sinh.</p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="panel block h-full transition-colors hover:border-brand-500">
              <p className="text-3xl" aria-hidden>{s.icon}</p>
              <h2 className="mt-2 text-lg font-bold text-brand-900">{s.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
