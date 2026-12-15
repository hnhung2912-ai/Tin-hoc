import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { shuffle } from "@/lib/text";
import type { QuizData } from "@/lib/games";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Trắc nghiệm tính giờ: máy chủ giữ đáp án và tự tính điểm, nên bảng xếp hạng không thể gian lận bằng cách sửa trên trình duyệt. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "student") return fail("Chỉ học sinh chơi được trò này.", 403);

  const b = (await req.json().catch(() => ({}))) as { action?: string; sessionId?: string; questionId?: string; choice?: number | null; elapsedMs?: number };
  const admin = createAdminClient();
  const { data: g } = await admin.from("game_sets").select("id, type, grade, topic, data, published").eq("id", id).maybeSingle();
  if (!g || g.type !== "quiz" || !g.published) return fail("Không tìm thấy trò chơi.", 404);
  const cfg = g.data as QuizData;
  const seconds = Math.min(60, Math.max(5, Number(cfg.seconds) || 20));
  const count = Math.min(30, Math.max(3, Number(cfg.count) || 10));

  if (b.action === "start") {
    let q = admin.from("bank_questions").select("id").eq("grade", g.grade);
    if (g.topic) q = q.eq("topic", g.topic);
    const { data: ids } = await q.limit(2000);
    const pool = shuffle((ids ?? []).map((r) => r.id as string)).slice(0, count);
    if (pool.length < 3) return fail("Ngân hàng chưa đủ câu hỏi cho trò chơi này. Em nhắn thầy/cô nhé.");

    const { data: qs } = await admin.from("bank_questions").select("id, question, options").in("id", pool);
    const byId = new Map((qs ?? []).map((r) => [r.id as string, r]));
    const ordered = pool.map((x) => byId.get(x)).filter(Boolean) as { id: string; question: string; options: string[] }[];

    const { data: s, error } = await admin
      .from("game_sessions")
      .insert({ game_id: id, student_id: me.id, question_ids: ordered.map((o) => o.id) })
      .select("id")
      .single();
    if (error || !s) return fail("Không bắt đầu được trò chơi.", 500);

    return NextResponse.json({
      sessionId: s.id,
      seconds,
      questions: ordered.map((o) => ({
        id: o.id,
        question: o.question,
        options: shuffle(o.options.map((text, i) => ({ i, text }))),
      })),
    });
  }

  if (b.action === "answer") {
    const { data: s } = await admin
      .from("game_sessions")
      .select("*")
      .eq("id", String(b.sessionId ?? ""))
      .eq("game_id", id)
      .eq("student_id", me.id)
      .maybeSingle();
    if (!s || s.finished_at) return fail("Lượt chơi đã kết thúc.", 409);

    const qid = String(b.questionId ?? "");
    const answered = (s.answered ?? {}) as Record<string, { choice: number | null; points: number }>;
    if (!(s.question_ids as string[]).includes(qid) || answered[qid]) return fail("Câu hỏi không hợp lệ.");

    const { data: q } = await admin.from("bank_questions").select("correct_index, explanation").eq("id", qid).maybeSingle();
    const choice = typeof b.choice === "number" && Number.isInteger(b.choice) ? b.choice : null;
    const correct = !!q && choice !== null && choice === q.correct_index;
    const elapsed = Math.min(seconds * 1000, Math.max(0, Number(b.elapsedMs) || 0));
    const points = correct ? 100 + Math.round(50 * (1 - elapsed / (seconds * 1000))) : 0;

    answered[qid] = { choice, points };
    const done = Object.keys(answered).length >= (s.question_ids as string[]).length;
    const score = (s.score as number) + points;
    await admin.from("game_sessions").update({ answered, score, finished_at: done ? new Date().toISOString() : null }).eq("id", s.id);

    if (done) {
      const right = Object.values(answered).filter((a) => a.points > 0).length;
      await admin.from("game_scores").insert({
        game_id: id,
        student_id: me.id,
        score,
        duration_ms: Date.now() - new Date(s.started_at).getTime(),
        detail: { correct: right, total: (s.question_ids as string[]).length },
      });
    }
    return NextResponse.json({ correct, correctIndex: q?.correct_index ?? null, explanation: q?.explanation ?? "", points, done, score });
  }

  return fail("Yêu cầu không hợp lệ.");
}
