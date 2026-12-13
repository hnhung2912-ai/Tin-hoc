import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET } from "@/lib/files";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên được xóa bài." }, { status: 403 });

  const admin = createAdminClient();
  const { data: subs } = await admin.from("submissions").select("file_path").eq("assignment_id", id).not("file_path", "is", null);
  const paths = (subs ?? []).map((s) => s.file_path as string);
  if (paths.length) await admin.storage.from(BUCKET).remove(paths);
  const { error } = await admin.from("assignments").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Không xóa được: " + error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
