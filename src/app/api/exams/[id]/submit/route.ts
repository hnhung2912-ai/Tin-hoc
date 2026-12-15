import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { GRACE_MS, buildReview, canReview, cleanAnswers, closeAttempt, loadQuestions, type AttemptRow, type ExamRow } from "@/lib/exam";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "student") return NextResponse.json({ error: "Không có quyền." }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as { attemptId?: string; answers?: unknown };
  const admin = createAdminClient();
  const [{ data: e }, { data: a }] = await Promise.all([
    admin.from("exams").select("*").eq("id", id).maybeSingle(),
    admin.from("exam_attempts").select("*").eq("id", String(b.attemptId ?? "")).eq("exam_id", id).eq("student_id", me.id).maybeSingle(),
  ]);
  const exam = e as ExamRow | null;
  const attempt = a as AttemptRow | null;
  if (!exam || !attempt) return NextResponse.json({ error: "Không tìm thấy lượt làm bài." }, { status: 404 });

  const qs = await loadQuestions(admin, id);
  let result: { score: number; correct: number; total: number; overtime: boolean; answers: Record<string, number> };

  if (attempt.submitted_at) {
    // Đã nộp trước đó (bấm hai lần, hoặc đã được tự chấm): trả lại kết quả cũ
    result = {
      score: Number(attempt.score ?? 0),
      correct: attempt.correct_count ?? 0,
      total: attempt.total ?? qs.length,
      overtime: attempt.overtime,
      answers: attempt.answers ?? {},
    };
  } else {
    const overtime = Date.now() > new Date(attempt.deadline_at).getTime() + GRACE_MS;
    // Quá giờ: bỏ qua đáp án gửi lên, chỉ chấm đáp án đã tự lưu trước hạn
    const answers = overtime ? cleanAnswers(attempt.answers, qs) : cleanAnswers(b.answers, qs);
    const r = await closeAttempt(admin, attempt, qs, answers, { overtime });
    result = { score: r.score, correct: r.correct, total: r.total, overtime, answers };
  }

  return NextResponse.json({
    score: result.score,
    correct: result.correct,
    total: result.total,
    overtime: result.overtime,
    review: canReview(exam) ? buildReview(qs, result.answers) : null,
    reviewLater: exam.show_answers === "after_close" && !canReview(exam),
  });
}
