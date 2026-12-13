import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import EditForm from "./EditForm";

export default async function EditAssignment({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("assignments")
    .select("id, title, description, due_at, allow_late, allowed_types, max_score, classes(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const a = data as unknown as {
    id: string; title: string; description: string; due_at: string; allow_late: boolean; allowed_types: string[]; max_score: number; classes: { name: string } | null;
  };

  const { count } = await supabase.from("submissions").select("*", { count: "exact", head: true }).eq("assignment_id", id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/quan-tri/bai-tap/${id}`} className="text-sm font-medium text-brand-600">← Quay lại trang chấm bài</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Sửa bài đã giao</h1>
      <EditForm
        id={a.id}
        className={a.classes?.name ?? "—"}
        submissionCount={count ?? 0}
        initial={{ title: a.title, description: a.description, dueAt: a.due_at, allowLate: a.allow_late, types: a.allowed_types, maxScore: a.max_score }}
      />
    </div>
  );
}
