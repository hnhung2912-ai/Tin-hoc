import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_HTML_BYTES } from "@/lib/html-lesson";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Tạo mới (không có id) hoặc cập nhật (có id) một bài giảng điện tử. Khi sửa, không gửi html thì giữ nguyên file cũ. */
export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return fail("Chỉ giáo viên được đăng bài giảng.", 403);

  const b = (await req.json().catch(() => ({}))) as {
    id?: string;
    title?: string;
    grade?: number;
    topic?: string;
    description?: string;
    published?: boolean;
    html?: string;
  };
  const title = String(b.title ?? "").trim();
  const grade = Math.round(Number(b.grade));
  if (!title || title.length > 200) return fail("Tên bài giảng cần từ 1 đến 200 ký tự.");
  if (!(grade >= 1 && grade <= 12)) return fail("Khối lớp không hợp lệ.");

  const row: Record<string, unknown> = {
    title,
    grade,
    topic: String(b.topic ?? "").trim().slice(0, 200),
    description: String(b.description ?? "").trim().slice(0, 1000),
    published: b.published !== false,
    updated_at: new Date().toISOString(),
  };

  if (typeof b.html === "string") {
    const size = Buffer.byteLength(b.html, "utf8");
    if (size > MAX_HTML_BYTES) return fail("File quá lớn (tối đa 3 MB). Hãy nén ảnh hoặc bỏ bớt dữ liệu nhúng.");
    if (!b.html.includes("<")) return fail("Nội dung không giống file HTML.");
    row.html = b.html;
    row.size_bytes = size;
  } else if (!b.id) return fail("Hãy chọn file HTML của bài giảng.");

  const admin = createAdminClient();
  if (b.id) {
    const { data, error } = await admin.from("html_lessons").update(row).eq("id", b.id).select("id");
    if (error) return fail("Không lưu được: " + error.message, 500);
    if (!data?.length) return fail("Không tìm thấy bài giảng.", 404);
    return NextResponse.json({ ok: true, id: b.id });
  }
  const { data, error } = await admin.from("html_lessons").insert({ ...row, created_by: me.id }).select("id").single();
  if (error || !data) return fail("Không lưu được: " + (error?.message ?? ""), 500);
  return NextResponse.json({ ok: true, id: data.id });
}
