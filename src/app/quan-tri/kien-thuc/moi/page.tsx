import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import LessonEditor from "../LessonEditor";

export default async function NewLesson() {
  await requireTeacher();
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("topic").limit(500);
  const topics = Array.from(new Set((data ?? []).map((d) => d.topic as string).filter(Boolean)));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/kien-thuc" className="text-sm font-medium text-brand-600">← Danh sách bài</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Soạn bài mới</h1>
      <LessonEditor topics={topics} />
    </div>
  );
}
