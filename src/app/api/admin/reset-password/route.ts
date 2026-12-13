import { NextResponse } from "next/server";
import { isTeacherRequest } from "@/lib/teacher-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomPassword } from "@/lib/student";

export async function POST(req: Request) {
  if (!(await isTeacherRequest())) return NextResponse.json({ error: "Chỉ giáo viên được dùng chức năng này." }, { status: 403 });

  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id) return NextResponse.json({ error: "Thiếu mã người dùng." }, { status: 400 });

  const admin = createAdminClient();
  const { data: target } = await admin.from("profiles").select("role").eq("id", id).maybeSingle();
  if (target?.role !== "student") return NextResponse.json({ error: "Chỉ đặt lại mật khẩu cho học sinh." }, { status: 400 });

  const password = randomPassword();
  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return NextResponse.json({ error: "Không đặt lại được mật khẩu." }, { status: 500 });
  return NextResponse.json({ password });
}
