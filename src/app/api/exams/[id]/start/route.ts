import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { finalizeExpired, loadQuestions, type AttemptRow, type ExamRow, type Layout, type QRow } from "@/lib/exam";
import { shuffle } from "@/lib/text";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Trả về đề cho học sinh: KHÔNG kèm đáp án đúng. Mỗi option giữ chỉ số gốc `i` để máy chủ chấm. */
function present(qs: QRow[], layout: Layout) {
  const byId = new Map(qs.map((q) => [q.id, q]));
  return layout.order
    .map((qid) => byId.get(qid))
    .filter(Boolean)
    .map((q) => ({
      id: q!.id,
      question: q!.question,
      options: (layout.options[q!.id] ?? q!.options.map((_, i) => i)).map((i) => ({ i, text: q!.options[i] })),
    }));
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "student") return fail("Chỉ học sinh được làm bài.", 403);

  const admin = createAdminClient();
  const { data: e } = await admin.from("exams").select("*").eq("id", id).maybeSingle();
  const exam = e as ExamRow | null;
  if (!exam || exam.class_id !== me.class_id) return fail("Không tìm thấy bài kiểm tra.", 404);

  await finalizeExpired(admin, { examId: id, studentId: me.id });
  const qs = await loadQuestions(admin, id);
  if (!qs.length) return fail("Bài kiểm tra chưa có câu hỏi.");

  const now = Date.now();
  const { data: open } = await admin
    .from("exam_attempts")
    .select("*")
    .eq("exam_id", id)
    .eq("student_id", me.id)
    .is("submitted_at", null)
    .order("started_at", { ascending: false })
    .limit(1);
  let attempt = (open?.[0] ?? null) as AttemptRow | null;

  if (attempt && now > new Date(attempt.deadline_at).getTime()) {
    return fail("Lượt làm bài trước của em đã hết giờ và đang được chấm tự động. Em quay lại sau ít phút.");
  }

  if (!attempt) {
    if (now < new Date(exam.open_at).getTime()) return fail("Chưa đến giờ mở bài.");
    if (now > new Date(exam.close_at).getTime()) return fail("Bài kiểm tra đã đóng.");
    const { count } = await admin.from("exam_attempts").select("*", { count: "exact", head: true }).eq("exam_id", id).eq("student_id", me.id);
    if ((count ?? 0) >= exam.max_attempts) return fail("Em đã dùng hết số lần làm bài.");

    const order = exam.shuffle ? shuffle(qs.map((q) => q.id)) : qs.map((q) => q.id);
    const options: Record<string, number[]> = {};
    for (const q of qs) {
      const idx = q.options.map((_, i) => i);
      options[q.id] = exam.shuffle ? shuffle(idx) : idx;
    }
    const { data: created, error } = await admin
      .from("exam_attempts")
      .insert({
        exam_id: id,
        student_id: me.id,
        attempt_no: (count ?? 0) + 1,
        deadline_at: new Date(now + exam.duration_min * 60_000).toISOString(),
        layout: { order, options },
      })
      .select("*")
      .single();
    if (error || !created) return fail("Không bắt đầu được bài làm. Em thử lại nhé.", 500);
    attempt = created as AttemptRow;
  }

  return NextResponse.json({
    attemptId: attempt.id,
    remainingSec: Math.max(0, Math.round((new Date(attempt.deadline_at).getTime() - Date.now()) / 1000)),
    answers: attempt.answers ?? {},
    questions: present(qs, attempt.layout),
  });
}
