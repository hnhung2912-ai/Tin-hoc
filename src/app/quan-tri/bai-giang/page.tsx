import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import { formatSize } from "@/lib/files";
import DeleteHtmlLesson from "./DeleteHtmlLesson";

type Row = { id: string; title: string; grade: number; topic: string; published: boolean; size_bytes: number; updated_at: string };

export default async function LecturesAdmin() {
  await requireTeacher();
  const supabase = await createClient();
  const [{ data }, { data: st }] = await Promise.all([
    supabase.from("html_lessons").select("id, title, grade, topic, published, size_bytes, updated_at").order("grade").order("title").limit(300),
    supabase.from("html_lesson_state").select("lesson_id").limit(20000),
  ]);
  const rows = (data ?? []) as Row[];
  const opened = new Map<string, number>();
  (st ?? []).forEach((s) => opened.set(s.lesson_id, (opened.get(s.lesson_id) ?? 0) + 1));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Bài giảng điện tử</h1>
        <div className="flex gap-2">
          <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
          <Link href="/quan-tri/bai-giang/moi" className="btn-primary">+ Đăng bài giảng</Link>
        </div>
      </div>
      <p className="text-slate-600">Đăng file HTML bài giảng tương tác của bạn. Học sinh học ngay trên web, làm đến đâu được lưu đến đó, và bạn xem lại được phiếu của từng em.</p>

      {rows.length === 0 && <div className="panel text-slate-600">Chưa có bài giảng nào. Bấm "Đăng bài giảng" để bắt đầu.</div>}
      {rows.map((r) => (
        <div key={r.id} className="panel flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href={`/bai-giang/${r.id}`} className="text-lg font-bold text-brand-700 hover:underline">🖥️ {r.title}</Link>
            <p className="text-sm text-slate-600">Lớp {r.grade}{r.topic && ` · ${r.topic}`} · {formatSize(r.size_bytes)} · sửa {fmtDateTime(r.updated_at)}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{r.published ? "Đang mở" : "Nháp"}</span>
            <Link href={`/quan-tri/bai-giang/${r.id}`} className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-100">{opened.get(r.id) ?? 0} học sinh đã học</Link>
            <Link href={`/quan-tri/bai-giang/${r.id}/sua`} className="btn-primary !px-3 !py-1.5 text-xs">Sửa</Link>
            <DeleteHtmlLesson id={r.id} title={r.title} />
          </div>
        </div>
      ))}
    </div>
  );
}
