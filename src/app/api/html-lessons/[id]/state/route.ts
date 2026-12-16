import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeState } from "@/lib/html-lesson";

/** Lưu tiến độ làm bài của học sinh trong bài giảng điện tử */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  if (me.role !== "student") return NextResponse.json({ ok: true, saved: false }); // giáo viên xem thử, không lưu

  const b = (await req.json().catch(() => ({}))) as { data?: unknown };
  const admin = createAdminClient();
  const { data: l } = await admin.from("html_lessons").select("id").eq("id", id).eq("published", true).maybeSingle();
  if (!l) return NextResponse.json({ error: "Không tìm thấy bài giảng." }, { status: 404 });

  const { error } = await admin
    .from("html_lesson_state")
    .upsert({ lesson_id: id, student_id: me.id, data: sanitizeState(b.data), updated_at: new Date().toISOString() }, { onConflict: "lesson_id,student_id" });
  if (error) return NextResponse.json({ error: "Không lưu được tiến độ." }, { status: 500 });
  return NextResponse.json({ ok: true, saved: true });
}
