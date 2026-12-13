import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET } from "@/lib/files";

/** Mở file bài nộp: chỉ giáo viên hoặc chính học sinh nộp bài. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  const admin = createAdminClient();
  const { data: s } = await admin.from("submissions").select("student_id, file_path, file_name, link_url").eq("id", id).maybeSingle();
  if (!s || (me.role !== "teacher" && s.student_id !== me.id)) return NextResponse.json({ error: "Không tìm thấy." }, { status: 404 });
  if (s.link_url) return NextResponse.redirect(s.link_url);
  if (!s.file_path) return NextResponse.json({ error: "Bài nộp không có file." }, { status: 404 });

  const { data, error } = await admin.storage.from(BUCKET).createSignedUrl(s.file_path, 120, { download: s.file_name ?? true });
  if (error || !data) return NextResponse.json({ error: "Không mở được file." }, { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
