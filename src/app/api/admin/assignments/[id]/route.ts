import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ALL_TYPES, BUCKET } from "@/lib/files";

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

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên được sửa bài." }, { status: 403 });

  const b = (await req.json().catch(() => ({}))) as {
    title?: string;
    description?: string;
    dueAt?: string;
    allowLate?: boolean;
    types?: string[];
    maxScore?: number;
  };
  const title = String(b.title ?? "").trim();
  const description = String(b.description ?? "").trim().slice(0, 2000);
  const types = (b.types ?? []).filter((t) => (ALL_TYPES as string[]).includes(t));
  const due = new Date(String(b.dueAt ?? ""));
  const maxScore = Number(b.maxScore ?? 10);

  if (!title || title.length > 200) return NextResponse.json({ error: "Tên bài tập cần từ 1 đến 200 ký tự." }, { status: 400 });
  if (isNaN(due.getTime())) return NextResponse.json({ error: "Hạn nộp không hợp lệ." }, { status: 400 });
  if (types.length === 0) return NextResponse.json({ error: "Hãy chọn ít nhất một loại bài nộp." }, { status: 400 });
  if (!isFinite(maxScore) || maxScore <= 0 || maxScore > 100) return NextResponse.json({ error: "Thang điểm phải lớn hơn 0 và không quá 100." }, { status: 400 });

  const admin = createAdminClient();

  // Không cho hạ thang điểm thấp hơn điểm đã chấm
  const { data: top } = await admin
    .from("submissions")
    .select("score")
    .eq("assignment_id", id)
    .not("score", "is", null)
    .order("score", { ascending: false })
    .limit(1);
  const highest = Number(top?.[0]?.score ?? 0);
  if (highest > maxScore) return NextResponse.json({ error: `Đã có bài chấm ${highest} điểm nên thang điểm không thể thấp hơn ${highest}.` }, { status: 400 });

  const { data, error } = await admin
    .from("assignments")
    .update({ title, description, due_at: due.toISOString(), allow_late: !!b.allowLate, allowed_types: types, max_score: maxScore })
    .eq("id", id)
    .select("id");
  if (error) return NextResponse.json({ error: "Không lưu được: " + error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
