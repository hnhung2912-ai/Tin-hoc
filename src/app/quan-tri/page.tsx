import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminHome() {
  const me = await requireTeacher();
  const supabase = await createClient();
  const [{ count: classCount }, { count: studentCount }] = await Promise.all([
    supabase.from("classes").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
  ]);

  const upcoming = [
    ["Ngân hàng câu hỏi, tạo đề 15 phút", "bước 3"],
    ["Quản lý trò chơi", "bước 4"],
    ["Nhật ký chatbot", "bước 5"],
    ["Thống kê và xuất bảng điểm Excel", "bước 7"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Trang quản trị</h1>
      <p className="mt-1 text-slate-600">Xin chào {me.full_name}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="panel"><div className="text-3xl font-extrabold text-brand-700">{classCount ?? 0}</div><div className="text-slate-600">Lớp học</div></div>
        <div className="panel"><div className="text-3xl font-extrabold text-brand-700">{studentCount ?? 0}</div><div className="text-slate-600">Học sinh</div></div>
        <Link href="/quan-tri/lop-hoc" className="panel flex items-center justify-between font-semibold text-brand-700 hover:border-brand-500">
          Quản lý lớp và học sinh <span aria-hidden>→</span>
        </Link>
      </div>
      <Link href="/quan-tri/bai-tap" className="panel mt-4 flex items-center justify-between font-semibold text-brand-700 hover:border-brand-500">
        Giao bài và chấm bài <span aria-hidden>→</span>
      </Link>
      <Link href="/quan-tri/kien-thuc" className="panel mt-4 flex items-center justify-between font-semibold text-brand-700 hover:border-brand-500">
        Soạn kiến thức trọng tâm <span aria-hidden>→</span>
      </Link>

      <h2 className="mt-10 text-lg font-bold">Sắp có</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {upcoming.map(([t, s]) => (
          <li key={t} className="flex justify-between rounded-xl border border-dashed border-brand-200 bg-white px-4 py-3 text-slate-600">
            <span>{t}</span><span className="text-sm text-slate-400">{s}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
