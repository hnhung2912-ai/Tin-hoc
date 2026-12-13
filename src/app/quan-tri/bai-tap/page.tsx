import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import CreateForm from "./CreateForm";
import DeleteButton from "./DeleteButton";

type Row = { id: string; title: string; class_id: string; due_at: string; classes: { name: string } | null };

export default async function AssignmentsAdmin() {
  await requireTeacher();
  const supabase = await createClient();
  const [{ data: classes }, { data: aData }, { data: subs }, { data: studs }] = await Promise.all([
    supabase.from("classes").select("id, name").order("name"),
    supabase.from("assignments").select("id, title, class_id, due_at, classes(name)").order("due_at", { ascending: false }).limit(100),
    supabase.from("submissions").select("assignment_id").limit(20000),
    supabase.from("profiles").select("class_id").eq("role", "student").limit(5000),
  ]);

  const rows = (aData ?? []) as unknown as Row[];
  const submitted = new Map<string, number>();
  (subs ?? []).forEach((s) => submitted.set(s.assignment_id, (submitted.get(s.assignment_id) ?? 0) + 1));
  const total = new Map<string, number>();
  (studs ?? []).forEach((s) => s.class_id && total.set(s.class_id, (total.get(s.class_id) ?? 0) + 1));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Giao bài và chấm bài</h1>
        <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
      </div>

      <CreateForm classes={(classes ?? []) as { id: string; name: string }[]} />

      <section className="space-y-3">
        {rows.length === 0 && <div className="panel text-slate-600">Chưa có bài tập nào.</div>}
        {rows.map((a) => (
          <div key={a.id} className="panel flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/quan-tri/bai-tap/${a.id}`} className="text-lg font-bold text-brand-700 hover:underline">
                {a.title}
              </Link>
              <p className="text-sm text-slate-600">
                Lớp {a.classes?.name ?? "—"} · hạn {fmtDateTime(a.due_at)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
                Đã nộp {submitted.get(a.id) ?? 0}/{total.get(a.class_id) ?? 0}
              </span>
              <Link href={`/quan-tri/bai-tap/${a.id}`} className="btn-primary !px-3 !py-1.5 text-xs">Chấm bài</Link>
              <Link href={`/quan-tri/bai-tap/${a.id}/sua`} className="btn-ghost !px-3 !py-1.5 text-xs">Sửa</Link>
              <DeleteButton id={a.id} title={a.title} />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
