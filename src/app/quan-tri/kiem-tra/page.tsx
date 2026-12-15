import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import DeleteExamButton from "./DeleteExamButton";

type Row = { id: string; title: string; class_id: string; duration_min: number; open_at: string; close_at: string; classes: { name: string } | null; exam_questions: { count: number }[] };

export default async function ExamsAdmin() {
  await requireTeacher();
  const supabase = await createClient();
  const [{ data }, { data: att }, { data: studs }] = await Promise.all([
    supabase.from("exams").select("id, title, class_id, duration_min, open_at, close_at, classes(name), exam_questions(count)").order("open_at", { ascending: false }).limit(100),
    supabase.from("exam_attempts").select("exam_id, student_id").not("submitted_at", "is", null).limit(20000),
    supabase.from("profiles").select("class_id").eq("role", "student").limit(5000),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const done = new Map<string, Set<string>>();
  (att ?? []).forEach((a) => {
    const s = done.get(a.exam_id) ?? new Set<string>();
    s.add(a.student_id);
    done.set(a.exam_id, s);
  });
  const total = new Map<string, number>();
  (studs ?? []).forEach((s) => s.class_id && total.set(s.class_id, (total.get(s.class_id) ?? 0) + 1));
  const now = Date.now();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Kiểm tra 15 phút</h1>
        <div className="flex gap-2">
          <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
          <Link href="/quan-tri/ngan-hang" className="btn-ghost">Ngân hàng câu hỏi</Link>
          <Link href="/quan-tri/kiem-tra/moi" className="btn-primary">+ Tạo bài kiểm tra</Link>
        </div>
      </div>

      {rows.length === 0 && <div className="panel text-slate-600">Chưa có bài kiểm tra nào. Hãy thêm câu hỏi vào ngân hàng rồi bấm "Tạo bài kiểm tra".</div>}

      {rows.map((e) => {
        const status = now < new Date(e.open_at).getTime() ? ["Chưa mở", "bg-slate-100 text-slate-700"] : now > new Date(e.close_at).getTime() ? ["Đã đóng", "bg-red-100 text-red-700"] : ["Đang mở", "bg-green-100 text-green-700"];
        return (
          <div key={e.id} className="panel flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/quan-tri/kiem-tra/${e.id}`} className="text-lg font-bold text-brand-700 hover:underline">{e.title}</Link>
              <p className="text-sm text-slate-600">
                Lớp {e.classes?.name} · {e.exam_questions?.[0]?.count ?? 0} câu · {e.duration_min} phút · mở {fmtDateTime(e.open_at)} → đóng {fmtDateTime(e.close_at)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status[1]}`}>{status[0]}</span>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">Đã làm {done.get(e.id)?.size ?? 0}/{total.get(e.class_id) ?? 0}</span>
              <Link href={`/quan-tri/kiem-tra/${e.id}`} className="btn-primary !px-3 !py-1.5 text-xs">Xem kết quả</Link>
              <DeleteExamButton id={e.id} title={e.title} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
