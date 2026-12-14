import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import DeleteLesson from "./DeleteLesson";

type Row = {
  id: string;
  title: string;
  grade: number;
  topic: string;
  published: boolean;
  updated_at: string;
  lesson_questions: { count: number }[];
  lesson_files: { count: number }[];
};

export default async function LessonsAdmin() {
  await requireTeacher();
  const supabase = await createClient();
  const { data } = await supabase
    .from("lessons")
    .select("id, title, grade, topic, published, updated_at, lesson_questions(count), lesson_files(count)")
    .order("grade")
    .order("topic")
    .order("title")
    .limit(500);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Kiến thức trọng tâm</h1>
        <div className="flex gap-2">
          <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
          <Link href="/quan-tri/kien-thuc/moi" className="btn-primary">+ Soạn bài mới</Link>
        </div>
      </div>

      {rows.length === 0 && <div className="panel text-slate-600">Chưa có bài nào. Bấm "Soạn bài mới" để bắt đầu.</div>}

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="panel flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/kien-thuc/${r.id}`} className="text-lg font-bold text-brand-700 hover:underline">{r.title}</Link>
              <p className="text-sm text-slate-600">
                Lớp {r.grade}
                {r.topic && ` · ${r.topic}`} · {r.lesson_questions?.[0]?.count ?? 0} câu hỏi · {r.lesson_files?.[0]?.count ?? 0} tệp · sửa {fmtDateTime(r.updated_at)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                {r.published ? "Đã đăng" : "Nháp"}
              </span>
              <Link href={`/quan-tri/kien-thuc/${r.id}/sua`} className="btn-primary !px-3 !py-1.5 text-xs">Sửa</Link>
              <DeleteLesson id={r.id} title={r.title} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
