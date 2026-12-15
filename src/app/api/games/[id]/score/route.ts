import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { maxScore, type GameType } from "@/lib/games";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Ghi điểm cho các trò chơi chạy trên trình duyệt (ghép cặp, sắp xếp, ô chữ). Điểm bị giới hạn bởi mức tối đa của trò chơi. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "student") return fail("Chỉ học sinh được lưu điểm.", 403);

  const b = (await req.json().catch(() => ({}))) as { score?: number; durationMs?: number; detail?: unknown };
  const admin = createAdminClient();
  const { data: g } = await admin.from("game_sets").select("id, type, data, published").eq("id", id).maybeSingle();
  if (!g || !g.published || g.type === "quiz" || g.type === "link") return fail("Không tìm thấy trò chơi.", 404);

  const duration = Math.round(Number(b.durationMs));
  if (!(duration >= 2000)) return fail("Kết quả không hợp lệ.");
  const cap = maxScore(g.type as GameType, g.data);
  const score = Math.min(cap, Math.max(0, Math.round(Number(b.score) || 0)));

  const { error } = await admin.from("game_scores").insert({ game_id: id, student_id: me.id, score, duration_ms: duration, detail: typeof b.detail === "object" ? b.detail : null });
  if (error) return fail("Không lưu được điểm.", 500);

  const { data: mine } = await admin.from("game_scores").select("score").eq("game_id", id).eq("student_id", me.id).order("score", { ascending: false }).limit(1);
  return NextResponse.json({ score, best: mine?.[0]?.score ?? score });
}
