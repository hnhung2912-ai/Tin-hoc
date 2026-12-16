import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên được xóa." }, { status: 403 });
  const { error } = await createAdminClient().from("html_lessons").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Không xóa được: " + error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
