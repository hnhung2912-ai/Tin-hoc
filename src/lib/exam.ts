import type { SupabaseClient } from "@supabase/supabase-js";

/** Thời gian chờ thêm (mạng chậm) sau khi hết giờ trước khi coi là quá giờ */
export const GRACE_MS = 90_000;

export type ShowAnswers = "never" | "after_submit" | "after_close";
export type ExamRow = {
  id: string;
  title: string;
  class_id: string;
  duration_min: number;
  open_at: string;
  close_at: string;
  max_attempts: number;
  show_answers: ShowAnswers;
  shuffle: boolean;
};
export type QRow = { id: string; question: string; options: string[]; correct_index: number; explanation: string; position: number };
export type Layout = { order: string[]; options: Record<string, number[]> };
export type AttemptRow = {
  id: string;
  exam_id: string;
  student_id: string;
  attempt_no: number;
  started_at: string;
  deadline_at: string;
  submitted_at: string | null;
  answers: Record<string, number>;
  layout: Layout;
  score: number | null;
  correct_count: number | null;
  total: number | null;
  overtime: boolean;
};

/** Chỉ giữ lại câu trả lời hợp lệ: đúng mã câu hỏi, đáp án là số 0..3 */
export function cleanAnswers(raw: unknown, qs: { id: string }[]): Record<string, number> {
  const ids = new Set(qs.map((q) => q.id));
  const out: Record<string, number> = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (ids.has(k) && typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3) out[k] = v;
    }
  }
  return out;
}

/** Thang điểm 10, làm tròn 2 chữ số */
export function gradeAnswers(qs: { id: string; correct_index: number }[], answers: Record<string, number>) {
  let correct = 0;
  for (const q of qs) if (answers[q.id] === q.correct_index) correct++;
  const total = qs.length;
  const score = total ? Math.round((correct / total) * 1000) / 100 : 0;
  return { correct, total, score };
}

export function canReview(exam: Pick<ExamRow, "show_answers" | "close_at">, now = Date.now()) {
  if (exam.show_answers === "after_submit") return true;
  if (exam.show_answers === "after_close") return now >= new Date(exam.close_at).getTime();
  return false;
}

export function buildReview(qs: QRow[], answers: Record<string, number>) {
  return qs
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      chosen: typeof answers[q.id] === "number" ? answers[q.id] : null,
      explanation: q.explanation,
    }));
}

export async function loadQuestions(admin: SupabaseClient, examId: string): Promise<QRow[]> {
  const { data } = await admin
    .from("exam_questions")
    .select("id, question, options, correct_index, explanation, position")
    .eq("exam_id", examId)
    .order("position");
  return (data ?? []) as QRow[];
}

/** Chấm và đóng một lượt làm bài */
export async function closeAttempt(
  admin: SupabaseClient,
  attempt: Pick<AttemptRow, "id" | "deadline_at">,
  qs: QRow[],
  answers: Record<string, number>,
  opts: { overtime: boolean; submittedAt?: string }
) {
  const g = gradeAnswers(qs, answers);
  const patch = {
    answers,
    submitted_at: opts.submittedAt ?? new Date().toISOString(),
    score: g.score,
    correct_count: g.correct,
    total: g.total,
    overtime: opts.overtime,
  };
  await admin.from("exam_attempts").update(patch).eq("id", attempt.id).is("submitted_at", null);
  return { ...g, ...patch };
}

/** Tự chấm các lượt làm bài đã hết giờ nhưng học sinh chưa nộp (đóng trình duyệt, mất mạng...) bằng đáp án đã tự lưu */
export async function finalizeExpired(admin: SupabaseClient, filter: { examId?: string; studentId?: string }) {
  const cutoff = new Date(Date.now() - GRACE_MS).toISOString();
  let q = admin.from("exam_attempts").select("id, exam_id, deadline_at, answers").is("submitted_at", null).lt("deadline_at", cutoff);
  if (filter.examId) q = q.eq("exam_id", filter.examId);
  if (filter.studentId) q = q.eq("student_id", filter.studentId);
  const { data } = await q.limit(500);
  const rows = (data ?? []) as { id: string; exam_id: string; deadline_at: string; answers: Record<string, number> }[];
  if (!rows.length) return;

  const cache = new Map<string, QRow[]>();
  for (const a of rows) {
    if (!cache.has(a.exam_id)) cache.set(a.exam_id, await loadQuestions(admin, a.exam_id));
    const qs = cache.get(a.exam_id)!;
    await closeAttempt(admin, a, qs, cleanAnswers(a.answers, qs), { overtime: false, submittedAt: a.deadline_at });
  }
}
