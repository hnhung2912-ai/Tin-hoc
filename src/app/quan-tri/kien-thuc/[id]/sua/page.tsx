import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import LessonEditor, { type ExistingFile } from "../../LessonEditor";

export default async function EditLesson({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, grade, topic, summary, content, published")
    .eq("id", id)
    .maybeSingle();
  if (!lesson) notFound();

  const [{ data: cards }, { data: files }, { data: all }] = await Promise.all([
    supabase.from("flashcards").select("front, back").eq("lesson_id", id).order("position"),
    supabase.from("lesson_files").select("id, file_path, file_name, file_size").eq("lesson_id", id).order("created_at"),
    supabase.from("lessons").select("topic").limit(500),
  ]);
  const topics = Array.from(new Set((all ?? []).map((d) => d.topic as string).filter(Boolean)));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/kien-thuc" className="text-sm font-medium text-brand-600">← Danh sách bài</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Sửa bài học</h1>
      <LessonEditor
        topics={topics}
        initial={{
          ...lesson,
          cards: (cards ?? []) as { front: string; back: string }[],
          files: (files ?? []) as ExistingFile[],
        }}
      />
    </div>
  );
}
