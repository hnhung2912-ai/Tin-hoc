import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET, extOf, safeName } from "@/lib/files";

/** Trả về danh sách link tải tạm thời của toàn bộ bài nộp; trình duyệt sẽ gom lại thành file .zip */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return NextResponse.json({ error: "Chỉ giáo viên." }, { status: 403 });

  const admin = createAdminClient();
  const { data } = await admin
    .from("submissions")
    .select("file_path, file_name, link_url, profiles!submissions_student_id_fkey(full_name, student_code)")
    .eq("assignment_id", id);
  const rows = (data ?? []) as unknown as {
    file_path: string | null;
    file_name: string | null;
    link_url: string | null;
    profiles: { full_name: string; student_code: string | null } | null;
  }[];

  const label = (r: (typeof rows)[number]) => safeName(`${r.profiles?.student_code ?? "hs"}_${r.profiles?.full_name ?? ""}`);

  const withFiles = rows.filter((r) => r.file_path);
  const { data: signed } = withFiles.length
    ? await admin.storage.from(BUCKET).createSignedUrls(withFiles.map((r) => r.file_path as string), 900)
    : { data: [] as { signedUrl: string }[] };

  const files = withFiles.map((r, i) => ({
    name: `${label(r)}.${extOf(r.file_name ?? r.file_path ?? "") || "bin"}`,
    url: signed?.[i]?.signedUrl ?? "",
  }));
  const links = rows.filter((r) => r.link_url).map((r) => ({ name: `${r.profiles?.student_code ?? ""} - ${r.profiles?.full_name ?? ""}`, url: r.link_url as string }));
  return NextResponse.json({ files: files.filter((f) => f.url), links });
}
