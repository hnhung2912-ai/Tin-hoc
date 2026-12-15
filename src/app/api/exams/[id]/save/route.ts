import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { GRACE_MS, cleanAnswers, loadQuestions } from "@/lib/exam";

/** Tự lưu đáp án đang chọn để mất mạng hoặc tắt trình duyệt vẫn không mất bài */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "student") return NextResponse.json({ error: "Không có quyền." }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as { attemptId?: string; answers?: unknown };
  const admin = createAdminClient();
  const { data: a } = await admin
    .from("exam_attempts")
    .select("id, deadline_at, submitted_at")
    .eq("id", String(b.attemptId ?? ""))
    .eq("exam_id", id)
    .eq("student_id", me.id)
    .maybeSingle();
  if (!a || a.submitted_at) return NextResponse.json({ error: "Lượt làm bài đã kết thúc." }, { status: 409 });
  if (Date.now() > new Date(a.deadline_at).getTime() + GRACE_MS) return NextResponse.json({ error: "Đã quá giờ." }, { status: 409 });

  const qs = await loadQuestions(admin, id);
  await admin.from("exam_attempts").update({ answers: cleanAnswers(b.answers, qs) }).eq("id", a.id);
  return NextResponse.json({ ok: true });
}
