import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { finalizeExpired, loadQuestions, type AttemptRow, type ExamRow } from "@/lib/exam";
import { fmtDateTime, fmtScore } from "@/lib/dates";
import ExportExcel, { type ResultRow } from "./ExportExcel";
import DeleteExamButton from "../DeleteExamButton";

export default async function ExamResults({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const admin = createAdminClient();

  const { data: e } = await admin.from("exams").select("*, classes(name)").eq("id", id).maybeSingle();
  if (!e) notFound();
  const exam = e as unknown as ExamRow & { classes: { name: string } | null };

  await finalizeExpired(admin, { examId: id });
  const [qs, { data: studs }, { data: att }] = await Promise.all([
    loadQuestions(admin, id),
    admin.from("profiles").select("id, full_name, student_code").eq("role", "student").eq("class_id", exam.class_id).limit(1000),
    admin.from("exam_attempts").select("*").eq("exam_id", id),
  ]);
  const attempts = (att ?? []) as AttemptRow[];

  const byStudent = new Map<string, AttemptRow[]>();
  attempts.forEach((a) => byStudent.set(a.student_id, [...(byStudent.get(a.student_id) ?? []), a]));

  const rows = ((studs ?? []) as { id: string; full_name: string; student_code: string }[])
    .sort((x, y) => (x.full_name.split(" ").pop() ?? "").localeCompare(y.full_name.split(" ").pop() ?? "", "vi") || x.full_name.localeCompare(y.full_name, "vi"))
    .map((s) => {
      const list = byStudent.get(s.id) ?? [];
      const done = list.filter((a) => a.submitted_at);
      const best = done.slice().sort((a, b) => Number(b.score ?? 0) - Number(a.score ?? 0))[0];
      const running = list.some((a) => !a.submitted_at);
      return {
        s,
        attempts: list.length,
        best,
        status: best ? (best.overtime ? "Quá giờ" : "Đã nộp") : running ? "Đang làm" : "Chưa làm",
      };
    });

  // Tỉ lệ làm đúng từng câu, tính trên bài điểm cao nhất của mỗi học sinh
  const stats = qs.map((q) => {
    let right = 0;
    let n = 0;
    rows.forEach((r) => {
      if (!r.best) return;
      n++;
      if (r.best.answers?.[q.id] === q.correct_index) right++;
    });
    return { q, right, n, pct: n ? Math.round((right / n) * 100) : null };
  });

  const submitted = rows.filter((r) => r.best);
  const avg = submitted.length ? submitted.reduce((t, r) => t + Number(r.best!.score ?? 0), 0) / submitted.length : null;

  const exportRows: ResultRow[] = rows.map((r) => ({
    code: r.s.student_code,
    name: r.s.full_name,
    attempts: r.attempts,
    score: r.best ? Number(r.best.score) : null,
    correct: r.best?.correct_count ?? null,
    total: r.best?.total ?? null,
    at: r.best?.submitted_at ? fmtDateTime(r.best.submitted_at) : "",
    status: r.status,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <Link href="/quan-tri/kiem-tra" className="text-sm font-medium text-brand-600">← Danh sách bài kiểm tra</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{exam.title}</h1>
          <p className="mt-1 text-slate-600">
            Lớp {exam.classes?.name} · {qs.length} câu · {exam.duration_min} phút · đã làm {submitted.length}/{rows.length}
            {avg !== null && ` · điểm trung bình ${fmtScore(Math.round(avg * 100) / 100)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportExcel rows={exportRows} fileName={`ket_qua_${exam.title}`} />
          <DeleteExamButton id={exam.id} title={exam.title} redirectTo="/quan-tri/kiem-tra" />
        </div>
      </div>

      <div className="panel overflow-x-auto !p-0">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-brand-100 bg-brand-50 text-slate-600">
            <tr><th className="px-3 py-2">Mã HS</th><th className="px-3 py-2">Họ và tên</th><th className="px-3 py-2">Trạng thái</th><th className="px-3 py-2">Điểm cao nhất</th><th className="px-3 py-2">Đúng</th><th className="px-3 py-2">Số lần</th><th className="px-3 py-2">Nộp lúc</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.s.id} className="border-b border-brand-50">
                <td className="px-3 py-2 font-mono">{r.s.student_code}</td>
                <td className="px-3 py-2">{r.s.full_name}</td>
                <td className={`px-3 py-2 ${r.status === "Chưa làm" ? "text-amber-700" : r.status === "Quá giờ" ? "text-red-700" : "text-green-700"}`}>{r.status}</td>
                <td className="px-3 py-2 font-bold">{r.best ? fmtScore(Number(r.best.score)) : "—"}</td>
                <td className="px-3 py-2">{r.best ? `${r.best.correct_count}/${r.best.total}` : "—"}</td>
                <td className="px-3 py-2">{r.attempts}</td>
                <td className="px-3 py-2">{r.best?.submitted_at ? fmtDateTime(r.best.submitted_at) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="panel">
        <h2 className="text-lg font-bold">Tỉ lệ làm đúng từng câu</h2>
        <p className="text-sm text-slate-600">Giúp bạn biết phần kiến thức nào cả lớp còn yếu (câu có tỉ lệ thấp nhất nên được ôn lại).</p>
        <ol className="mt-3 space-y-2">
          {stats.map((s, i) => (
            <li key={s.q.id} className="rounded-xl border border-brand-100 p-3">
              <div className="flex items-start justify-between gap-3">
                <p><b>Câu {i + 1}.</b> {s.q.question}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-sm font-bold ${s.pct === null ? "bg-slate-100 text-slate-600" : s.pct < 50 ? "bg-red-100 text-red-700" : s.pct < 80 ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                  {s.pct === null ? "—" : `${s.pct}% đúng`}
                </span>
              </div>
              <p className="mt-1 text-sm text-green-700">Đáp án đúng: {s.q.options[s.q.correct_index]}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
