import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET, extOf, kindOfExt, maxBytes } from "@/lib/files";
import { fail, loadOpenAssignment } from "@/lib/submission-guard";

/** Bước 2: ghi nhận bài nộp (file đã tải lên xong, hoặc một đường link). */
export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "student") return fail("Chỉ học sinh được nộp bài.", 403);

  const body = (await req.json().catch(() => ({}))) as {
    assignmentId?: string;
    filePath?: string;
    fileName?: string;
    linkUrl?: string;
  };
  const admin = createAdminClient();
  const res = await loadOpenAssignment(admin, me, body.assignmentId);
  if (res.error) return res.error;
  const { a, late } = res;

  const record: Record<string, unknown> = {
    assignment_id: a.id,
    student_id: me.id,
    submitted_at: new Date().toISOString(),
    is_late: late,
    score: null,
    feedback: null,
    graded_at: null,
    file_path: null,
    file_name: null,
    file_size: null,
    link_url: null,
  };

  if (body.linkUrl) {
    if (!a.allowed_types.includes("link")) return fail("Bài tập này không nhận link.");
    let u: URL;
    try {
      u = new URL(body.linkUrl.trim());
    } catch {
      return fail("Link không hợp lệ.");
    }
    if (u.protocol !== "https:" || body.linkUrl.length > 500) return fail("Link phải bắt đầu bằng https:// và không quá dài.");
    record.link_url = u.toString();
  } else if (body.filePath) {
    const prefix = `${a.id}/${me.id}/`;
    if (!body.filePath.startsWith(prefix) || body.filePath.includes("..")) return fail("Đường dẫn file không hợp lệ.");
    const base = body.filePath.slice(prefix.length);
    const { data: listed } = await admin.storage.from(BUCKET).list(`${a.id}/${me.id}`, { search: base, limit: 5 });
    const obj = listed?.find((o) => o.name === base);
    if (!obj) return fail("Chưa thấy file trên hệ thống. Em hãy thử nộp lại.");
    const size = Number((obj.metadata as { size?: number } | null)?.size ?? 0);
    const kind = kindOfExt(extOf(base));
    if (!kind || !a.allowed_types.includes(kind) || size > maxBytes(kind)) {
      await admin.storage.from(BUCKET).remove([body.filePath]);
      return fail("File không hợp lệ.");
    }
    record.file_path = body.filePath;
    record.file_name = String(body.fileName ?? base).slice(0, 200);
    record.file_size = size;
  } else {
    return fail("Em chưa chọn file hoặc dán link.");
  }

  // Xóa file cũ nếu nộp lại
  const { data: old } = await admin
    .from("submissions")
    .select("file_path")
    .eq("assignment_id", a.id)
    .eq("student_id", me.id)
    .maybeSingle();

  const { error } = await admin.from("submissions").upsert(record, { onConflict: "assignment_id,student_id" });
  if (error) return fail("Không lưu được bài nộp: " + error.message, 500);

  if (old?.file_path && old.file_path !== record.file_path) await admin.storage.from(BUCKET).remove([old.file_path]);
  return NextResponse.json({ ok: true, late });
}
