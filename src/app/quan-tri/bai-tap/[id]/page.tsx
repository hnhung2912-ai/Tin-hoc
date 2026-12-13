import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import { formatSize } from "@/lib/files";
import GradeRow, { type RowData } from "./GradeRow";
import BulkDownload from "./BulkDownload";
import DeleteButton from "../DeleteButton";

export default async function GradePage({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();

  const { data: a } = await supabase
    .from("assignments")
    .select("id, title, description, class_id, due_at, max_score, classes(name)")
    .eq("id", id)
    .maybeSingle();
  if (!a) notFound();
  const assignment = a as unknown as {
    id: string; title: string; description: string; class_id: string; due_at: string; max_score: number; classes: { name: string } | null;
  };

  const [{ data: students }, { data: subs }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, student_code").eq("role", "student").eq("class_id", assignment.class_id).limit(1000),
    supabase.from("submissions").select("id, student_id, file_name, file_size, link_url, submitted_at, is_late, score, feedback").eq("assignment_id", id),
  ]);

  type Sub = { id: string; student_id: string; file_name: string | null; file_size: number | null; link_url: string | null; submitted_at: string; is_late: boolean; score: number | null; feedback: string | null };
  const subMap = new Map(((subs ?? []) as Sub[]).map((s) => [s.student_id, s]));

  const rows: RowData[] = ((students ?? []) as { id: string; full_name: string; student_code: string }[])
    .sort((x, y) => x.full_name.split(" ").pop()!.localeCompare(y.full_name.split(" ").pop()!, "vi") || x.full_name.localeCompare(y.full_name, "vi"))
    .map((s) => {
      const sub = subMap.get(s.id);
      return {
        studentId: s.id,
        code: s.student_code,
        name: s.full_name,
        submissionId: sub?.id ?? null,
        submittedAt: sub ? fmtDateTime(sub.submitted_at) : null,
        isLate: sub?.is_late ?? false,
        fileLabel: sub ? (sub.link_url ? "Mở link" : `${sub.file_name} (${formatSize(sub.file_size)})`) : null,
        score: sub?.score ?? null,
        feedback: sub?.feedback ?? null,
      };
    });

  const done = rows.filter((r) => r.submissionId).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <Link href="/quan-tri/bai-tap" className="text-sm font-medium text-brand-600">← Danh sách bài tập</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{assignment.title}</h1>
          <p className="mt-1 text-slate-600">
            Lớp {assignment.classes?.name} · hạn {fmtDateTime(assignment.due_at)} · thang điểm {assignment.max_score} · đã nộp {done}/{rows.length}
          </p>
          {assignment.description && <p className="mt-2 whitespace-pre-line text-slate-700">{assignment.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/quan-tri/bai-tap/${assignment.id}/sua`} className="btn-ghost !px-3 !py-1.5 text-xs">Sửa bài</Link>
          <DeleteButton id={assignment.id} title={assignment.title} redirectTo="/quan-tri/bai-tap" />
        </div>
      </div>

      <BulkDownload assignmentId={assignment.id} title={assignment.title} />

      <div className="panel overflow-x-auto !p-0">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className="border-b border-brand-100 bg-brand-50 text-slate-600">
            <tr>
              <th className="px-3 py-2">Mã HS</th>
              <th className="px-3 py-2">Họ và tên</th>
              <th className="px-3 py-2">Trạng thái</th>
              <th className="px-3 py-2">Bài nộp</th>
              <th className="px-3 py-2">Điểm</th>
              <th className="px-3 py-2">Nhận xét</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.studentId} className="border-b border-brand-50 align-middle">
                <td className="px-3 py-2 font-mono">{r.code}</td>
                <td className="px-3 py-2">{r.name}</td>
                <GradeRow row={r} maxScore={assignment.max_score} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
