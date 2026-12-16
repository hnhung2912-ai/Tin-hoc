import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import { countFilled, sanitizeState } from "@/lib/html-lesson";
import DeleteHtmlLesson from "../DeleteHtmlLesson";

type St = { student_id: string; data: unknown; updated_at: string; profiles: { full_name: string; student_code: string | null; classes: { name: string } | null } | null };

export default async function LectureProgress({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();

  const { data: l } = await supabase.from("html_lessons").select("id, title, grade, topic").eq("id", id).maybeSingle();
  if (!l) notFound();
  const { data } = await supabase
    .from("html_lesson_state")
    .select("student_id, data, updated_at, profiles(full_name, student_code, classes(name))")
    .eq("lesson_id", id)
    .limit(1000);

  const rows = ((data ?? []) as unknown as St[])
    .map((s) => ({ ...s, filled: countFilled(sanitizeState(s.data)) }))
    .sort((a, b) => (a.profiles?.classes?.name ?? "").localeCompare(b.profiles?.classes?.name ?? "", "vi") || (a.profiles?.full_name ?? "").localeCompare(b.profiles?.full_name ?? "", "vi"));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <Link href="/quan-tri/bai-giang" className="text-sm font-medium text-brand-600">← Danh sách bài giảng</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{l.title}</h1>
          <p className="mt-1 text-slate-600">Lớp {l.grade}{l.topic && ` · ${l.topic}`} · {rows.length} học sinh đã vào học</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/bai-giang/${l.id}`} className="btn-ghost">Xem thử bài giảng</Link>
          <DeleteHtmlLesson id={l.id} title={l.title} redirectTo="/quan-tri/bai-giang" />
        </div>
      </div>

      <div className="panel overflow-x-auto !p-0">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="border-b border-brand-100 bg-brand-50 text-slate-600">
            <tr><th className="px-3 py-2">Lớp</th><th className="px-3 py-2">Mã HS</th><th className="px-3 py-2">Họ và tên</th><th className="px-3 py-2">Số ô đã làm</th><th className="px-3 py-2">Lần cuối</th><th className="px-3 py-2" /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td className="px-3 py-4 text-slate-600" colSpan={6}>Chưa có học sinh nào vào học bài này.</td></tr>}
            {rows.map((r) => (
              <tr key={r.student_id} className="border-b border-brand-50">
                <td className="px-3 py-2">{r.profiles?.classes?.name ?? "—"}</td>
                <td className="px-3 py-2 font-mono">{r.profiles?.student_code ?? "—"}</td>
                <td className="px-3 py-2">{r.profiles?.full_name ?? "—"}</td>
                <td className="px-3 py-2 font-bold">{r.filled}</td>
                <td className="px-3 py-2">{fmtDateTime(r.updated_at)}</td>
                <td className="px-3 py-2 text-right"><Link href={`/bai-giang/${l.id}?hs=${r.student_id}`} className="btn-primary !px-3 !py-1.5 text-xs">Xem phiếu</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-600">"Xem phiếu" mở bài giảng đúng như học sinh đã để lại (các ô đã nhập). Bạn có thể bấm các nút "Kiểm tra phiếu" trong bài để xem kết quả, thao tác của bạn không bị lưu vào bài của học sinh.</p>
    </div>
  );
}
