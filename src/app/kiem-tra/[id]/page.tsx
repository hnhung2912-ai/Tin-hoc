import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildReview, canReview, finalizeExpired, loadQuestions, type AttemptRow, type ExamRow } from "@/lib/exam";
import { fmtDateTime, fmtScore } from "@/lib/dates";
import ReviewList from "@/components/ReviewList";
import ExamRunner from "./ExamRunner";

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  if (me.role === "teacher") redirect(`/quan-tri/kiem-tra/${id}`);

  const admin = createAdminClient();
  const { data: e } = await admin.from("exams").select("*").eq("id", id).maybeSingle();
  const exam = e as ExamRow | null;
  if (!exam || exam.class_id !== me.class_id) notFound();

  await finalizeExpired(admin, { examId: id, studentId: me.id });
  const [qs, { data: at }] = await Promise.all([
    loadQuestions(admin, id),
    admin.from("exam_attempts").select("*").eq("exam_id", id).eq("student_id", me.id).order("attempt_no"),
  ]);
  const attempts = (at ?? []) as AttemptRow[];
  const now = Date.now();
  const running = attempts.find((a) => !a.submitted_at && now <= new Date(a.deadline_at).getTime());
  const finished = attempts.filter((a) => a.submitted_at);
  const open = now >= new Date(exam.open_at).getTime() && now <= new Date(exam.close_at).getTime();
  const canStart = !!running || (open && attempts.length < exam.max_attempts);

  const last = finished[finished.length - 1];
  const review = last && canReview(exam, now) ? buildReview(qs, last.answers ?? {}) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/kiem-tra" className="text-sm font-medium text-brand-600">← Danh sách bài kiểm tra</Link>

      {canStart ? (
        <ExamRunner examId={exam.id} title={exam.title} durationMin={exam.duration_min} count={qs.length} resume={!!running} attemptsLeft={exam.max_attempts - attempts.length} />
      ) : (
        <>
          <h1 className="mt-3 text-2xl font-extrabold text-brand-900 sm:text-3xl">{exam.title}</h1>
          <div className="panel mt-4">
            {finished.length === 0 ? (
              <p>
                {now < new Date(exam.open_at).getTime()
                  ? `Bài kiểm tra mở lúc ${fmtDateTime(exam.open_at)}.`
                  : now > new Date(exam.close_at).getTime()
                    ? "Bài kiểm tra đã đóng và em chưa làm bài này."
                    : "Em đã dùng hết số lần làm bài."}
              </p>
            ) : (
              <p>{now > new Date(exam.close_at).getTime() || attempts.length >= exam.max_attempts ? "Em không còn lượt làm bài nào cho bài này." : ""}</p>
            )}
          </div>
        </>
      )}

      {finished.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold text-brand-900">Kết quả của em</h2>
          <ul className="mt-3 space-y-2">
            {finished.map((a) => (
              <li key={a.id} className="panel !p-3">
                Lần {a.attempt_no}: <b className="text-xl text-brand-700">{fmtScore(Number(a.score))}</b> điểm ({a.correct_count}/{a.total} câu đúng) · nộp lúc {fmtDateTime(a.submitted_at)}
                {a.overtime && <span className="ml-2 rounded bg-red-100 px-1.5 text-xs text-red-700">quá giờ</span>}
              </li>
            ))}
          </ul>
          {review ? (
            <>
              <h3 className="mt-6 mb-3 text-lg font-bold">Xem lại bài làm lần {last.attempt_no}</h3>
              <ReviewList items={review} />
            </>
          ) : (
            exam.show_answers === "after_close" && now < new Date(exam.close_at).getTime() && (
              <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm">Đáp án sẽ hiện sau khi bài kiểm tra đóng lúc {fmtDateTime(exam.close_at)}.</p>
            )
          )}
        </section>
      )}
    </div>
  );
}
