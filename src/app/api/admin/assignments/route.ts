import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_TYPES } from "@/lib/files";

export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên được giao bài." }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as {
    title?: string;
    description?: string;
    classIds?: string[];
    dueAt?: string;
    allowLate?: boolean;
    types?: string[];
  };
  const title = String(b.title ?? "").trim();
  const description = String(b.description ?? "").trim().slice(0, 2000);
  const types = (b.types ?? []).filter((t) => (ALL_TYPES as string[]).includes(t));
  const due = new Date(String(b.dueAt ?? ""));
  const classIds = Array.isArray(b.classIds) ? b.classIds : [];

  if (!title || title.length > 200) return NextResponse.json({ error: "Tên bài tập cần từ 1 đến 200 ký tự." }, { status: 400 });
  if (classIds.length === 0) return NextResponse.json({ error: "Hãy chọn ít nhất một lớp." }, { status: 400 });
  if (isNaN(due.getTime())) return NextResponse.json({ error: "Hạn nộp không hợp lệ." }, { status: 400 });
  if (types.length === 0) return NextResponse.json({ error: "Hãy chọn ít nhất một loại bài nộp." }, { status: 400 });

  const admin = createAdminClient();
  const { data: found } = await admin.from("classes").select("id").in("id", classIds);
  const ids = (found ?? []).map((c) => c.id as string);
  if (ids.length === 0) return NextResponse.json({ error: "Không tìm thấy lớp đã chọn." }, { status: 400 });

  const rows = ids.map((class_id) => ({
    title,
    description,
    class_id,
    due_at: due.toISOString(),
    allow_late: !!b.allowLate,
    allowed_types: types,
    created_by: me.id,
  }));
  const { error } = await admin.from("assignments").insert(rows);
  if (error) return NextResponse.json({ error: "Không tạo được bài tập: " + error.message }, { status: 500 });
  return NextResponse.json({ ok: true, count: rows.length });
}
