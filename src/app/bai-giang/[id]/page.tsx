import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import LessonFrame from "./LessonFrame";

export default async function LecturePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hs?: string }> }) {
  const { id } = await params;
  const { hs } = await searchParams;
  const me = await requireProfile();
  const supabase = await createClient();

  const { data: l } = await supabase.from("html_lessons").select("id, title, grade, topic, description, published").eq("id", id).maybeSingle();
  if (!l) notFound();

  const teacher = me.role === "teacher";
  const viewing = teacher && hs && /^[0-9a-f-]{36}$/i.test(hs) ? hs : null;
  let who = "";
  if (viewing) {
    const { data: p } = await supabase.from("profiles").select("full_name, classes(name)").eq("id", viewing).maybeSingle();
    const c = (p as unknown as { full_name: string; classes: { name: string } | null } | null);
    who = c ? `${c.full_name}${c.classes ? ` (lớp ${c.classes.name})` : ""}` : "";
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/bai-giang" className="text-sm font-medium text-brand-600">← Tất cả bài giảng</Link>
      <p className="mt-3 text-sm font-semibold text-brand-600">
        Lớp {l.grade}{l.topic && ` · ${l.topic}`}
        {!l.published && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-amber-700">Bản nháp</span>}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-brand-900 sm:text-3xl">{l.title}</h1>
      {l.description && <p className="mt-2 text-slate-600">{l.description}</p>}
      {viewing && <p className="mt-3 rounded-xl bg-sun-400/30 p-3 font-semibold">Đang xem phiếu làm bài của: {who || "học sinh"}</p>}

      <div className="mt-4">
        <LessonFrame lessonId={l.id} src={`/bai-giang/${l.id}/noi-dung${viewing ? `?hs=${viewing}` : ""}`} readOnly={teacher} title={l.title} />
      </div>

      {!teacher && (
        <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-slate-700">
          Làm xong phiếu học tập? Em dùng nút <b>In / Lưu PDF</b> trong bài giảng rồi nộp file ở mục <Link href="/nop-bai" className="font-semibold text-brand-600 underline">Nộp bài</Link>.
        </p>
      )}
    </div>
  );
}
