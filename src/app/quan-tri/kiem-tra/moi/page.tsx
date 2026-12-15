import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ExamForm, { type PickItem } from "./ExamForm";

export default async function NewExam() {
  await requireTeacher();
  const supabase = await createClient();
  const [{ data: classes }, { data: bank }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name"),
    supabase.from("bank_questions").select("id, grade, topic, question").order("grade").order("topic").limit(2000),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/quan-tri/kiem-tra" className="text-sm font-medium text-brand-600">← Danh sách bài kiểm tra</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Tạo bài kiểm tra</h1>
      <ExamForm classes={(classes ?? []) as { id: string; name: string }[]} bank={(bank ?? []) as PickItem[]} />
    </div>
  );
}
