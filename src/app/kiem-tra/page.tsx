import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { finalizeExpired } from "@/lib/exam";
import { fmtDateTime, fmtScore } from "@/lib/dates";

type ExamItem = { id: string; title: string; duration_min: number; open_at: string; close_at: string; max_attempts: number; exam_questions: { count: number }[] };
type Att = { exam_id: string; submitted_at: string | null; score: number | null; correct_count: number | null; total: number | null };

export default async function ExamsPage() {
  const me = await requireProfile();
  if (me.role === "teacher") redirect("/quan-tri/kiem-tra");
  const admin = createAdminClient();
  await finalizeExpired(admin, { studentId: me.id });

  const [{ data: ex }, { data: at }] = await Promise.all([
    me.class_id
      ? admin.from("exams").select("id, title, duration_min, open_at, close_at, max_attempts, exam_questions(count)").eq("class_id", me.class_id).order("open_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [] }),
    admin.from("exam_attempts").select("exam_id, submitted_at, score, correct_count, total").eq("student_id", me.id),
  ]);
  const exams = (ex ?? []) as unknown as ExamItem[];
  const attempts = (at ?? []) as Att[];
  const now = Date.now();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Kiểm tra 15 phút</h1>
      <p className="mt-1 text-slate-600">Lớp {me.classes?.name ?? "—"}</p>

      {exams.length === 0 && <div className="panel mt-6 text-slate-600">Hiện chưa có bài kiểm tra nào cho lớp em.</div>}

      <div className="mt-6 space-y-4">
        {exams.map((e) => {
          const mine = attempts.filter((a) => a.exam_id === e.id);
          const done = mine.filter((a) => a.submitted_at);
          const best = done.slice().sort((a, b) => Number(b.score ?? 0) - Number(a.score ?? 0))[0];
          const running = mine.some((a) => !a.submitted_at);
          const notYet = now < new Date(e.open_at).getTime();
          const closed = now > new Date(e.close_at).getTime();
          const badge = running ? ["Đang làm dở", "bg-amber-100 text-amber-700"] : notYet ? ["Chưa mở", "bg-slate-100 text-slate-700"] : closed ? ["Đã đóng", "bg-red-100 text-red-700"] : ["Đang mở", "bg-green-100 text-green-700"];
          return (
            <article key={e.id} className="panel">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-brand-900">{e.title}</h2>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge[1]}`}>{badge[0]}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {e.exam_questions?.[0]?.count ?? 0} câu · {e.duration_min} phút · làm được {e.max_attempts} lần · mở {fmtDateTime(e.open_at)}, đóng {fmtDateTime(e.close_at)}
              </p>
              {best && (
                <p className="mt-3">
                  Điểm cao nhất: <b className="text-xl text-brand-700">{fmtScore(Number(best.score))}</b> ({best.correct_count}/{best.total} câu đúng) · đã làm {done.length}/{e.max_attempts} lần
                </p>
              )}
              <Link href={`/kiem-tra/${e.id}`} className="btn-primary mt-4">
                {running ? "Tiếp tục làm bài" : best ? "Xem chi tiết" : "Vào làm bài"}
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
