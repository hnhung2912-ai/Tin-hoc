import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import HtmlLessonEditor from "../../HtmlLessonEditor";

export default async function EditLecture({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("html_lessons").select("id, title, grade, topic, description, published, size_bytes").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/bai-giang" className="text-sm font-medium text-brand-600">← Danh sách bài giảng</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Sửa bài giảng</h1>
      <HtmlLessonEditor initial={data} />
    </div>
  );
}
