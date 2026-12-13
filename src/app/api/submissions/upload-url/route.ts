import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET, extOf, kindOfExt, maxBytes, safeName } from "@/lib/files";
import { fail, loadOpenAssignment } from "@/lib/submission-guard";

/** Bước 1 của việc nộp file: kiểm tra rồi cấp "vé" để trình duyệt tải file thẳng lên kho lưu trữ. */
export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "student") return fail("Chỉ học sinh được nộp bài.", 403);

  const body = (await req.json().catch(() => ({}))) as { assignmentId?: string; fileName?: string; fileSize?: number };
  const admin = createAdminClient();
  const res = await loadOpenAssignment(admin, me, body.assignmentId);
  if (res.error) return res.error;
  const { a } = res;

  const name = String(body.fileName ?? "");
  const kind = kindOfExt(extOf(name));
  if (!kind || !a.allowed_types.includes(kind)) return fail("Loại file này không được nhận cho bài tập này.");
  const size = Number(body.fileSize ?? 0);
  if (!size || size > maxBytes(kind)) return fail("File quá lớn hoặc rỗng.");

  const path = `${a.id}/${me.id}/${Date.now()}_${safeName(name)}`;
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return fail("Không tạo được lượt tải lên: " + (error?.message ?? ""), 500);
  return NextResponse.json({ path, token: data.token });
}
