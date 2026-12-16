import { getProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { LESSON_HEADERS, injectShim, sanitizeState, type LessonState } from "@/lib/html-lesson";

/** Phát nội dung bài giảng cho người đã đăng nhập, kèm tiến độ đã lưu, trong khung cách ly. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getProfile();
  if (!me) return new Response("Bạn cần đăng nhập.", { status: 401 });

  const admin = createAdminClient();
  const { data: l } = await admin.from("html_lessons").select("html, published").eq("id", id).maybeSingle();
  if (!l || (!l.published && me.role !== "teacher")) return new Response("Không tìm thấy bài giảng.", { status: 404 });

  // Học sinh nhận tiến độ của chính mình; giáo viên có thể xem phiếu của một học sinh (?hs=...)
  let studentId: string | null = me.role === "student" ? me.id : null;
  const hs = new URL(req.url).searchParams.get("hs");
  if (me.role === "teacher" && hs && /^[0-9a-f-]{36}$/i.test(hs)) studentId = hs;

  let state: LessonState = {};
  if (studentId) {
    const { data: s } = await admin.from("html_lesson_state").select("data").eq("lesson_id", id).eq("student_id", studentId).maybeSingle();
    state = sanitizeState(s?.data);
  }
  return new Response(injectShim(l.html as string, state), { headers: LESSON_HEADERS });
}
