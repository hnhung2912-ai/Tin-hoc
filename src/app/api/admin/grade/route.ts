import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên được chấm bài." }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as { submissionId?: string; score?: number | null; feedback?: string };
  if (!b.submissionId) return NextResponse.json({ error: "Thiếu mã bài nộp." }, { status: 400 });

  const admin = createAdminClient();
  const { data: s } = await admin.from("submissions").select("id, assignments(max_score)").eq("id", b.submissionId).maybeSingle();
  if (!s) return NextResponse.json({ error: "Không tìm thấy bài nộp." }, { status: 404 });
  const max = Number((s as unknown as { assignments: { max_score: number } | null }).assignments?.max_score ?? 10);

  let score: number | null = null;
  if (b.score !== null && b.score !== undefined && String(b.score) !== "") {
    score = Number(b.score);
    if (!isFinite(score) || score < 0 || score > max) return NextResponse.json({ error: `Điểm phải từ 0 đến ${max}.` }, { status: 400 });
    score = Math.round(score * 100) / 100;
  }

  const { error } = await admin
    .from("submissions")
    .update({ score, feedback: String(b.feedback ?? "").slice(0, 1000) || null, graded_at: score === null ? null : new Date().toISOString() })
    .eq("id", b.submissionId);
  if (error) return NextResponse.json({ error: "Không lưu được điểm." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
