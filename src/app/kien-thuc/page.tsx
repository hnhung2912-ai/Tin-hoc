import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import LessonList, { type LessonItem } from "./LessonList";

type Row = {
  id: string;
  title: string;
  grade: number;
  topic: string;
  summary: string;
  lesson_questions: { count: number }[];
  lesson_files: { count: number }[];
};

export default async function KnowledgePage() {
  const me = await requireProfile();
  const supabase = await createClient();

  const [{ data }, { data: marks }] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, title, grade, topic, summary, lesson_questions(count), lesson_files(count)")
      .eq("published", true)
      .order("grade")
      .order("topic")
      .order("title")
      .limit(500),
    supabase.from("lesson_bookmarks").select("lesson_id").limit(1000),
  ]);

  const lessons: LessonItem[] = ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    grade: r.grade,
    topic: r.topic,
    summary: r.summary,
    questions: r.lesson_questions?.[0]?.count ?? 0,
    files: r.lesson_files?.[0]?.count ?? 0,
  }));

  // Đoán khối lớp từ tên lớp (6A1 → 6) để chọn sẵn cho học sinh
  const m = me.classes?.name?.match(/^\d{1,2}/);
  const defaultGrade = m ? Number(m[0]) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Kiến thức trọng tâm</h1>
        {me.role === "teacher" && <Link href="/quan-tri/kien-thuc" className="btn-primary">Soạn và quản lý bài</Link>}
      </div>
      <p className="mt-1 mb-6 text-slate-600">Ôn lại ý chính từng bài, tải tài liệu và luyện bằng thẻ ghi nhớ.</p>
      <LessonList
        lessons={lessons}
        marked={(marks ?? []).map((x) => x.lesson_id as string)}
        defaultGrade={defaultGrade}
        canBookmark={me.role === "student"}
      />
    </div>
  );
}
