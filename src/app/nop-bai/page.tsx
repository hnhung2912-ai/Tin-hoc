import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TYPE_LABELS, formatSize, type AssignmentType } from "@/lib/files";
import { fmtDateTime, fmtScore } from "@/lib/dates";
import SubmitForm from "./SubmitForm";

type Assignment = {
  id: string;
  title: string;
  description: string;
  due_at: string;
  allow_late: boolean;
  allowed_types: string[];
  max_score: number;
};
type Submission = {
  id: string;
  assignment_id: string;
  file_name: string | null;
  file_size: number | null;
  link_url: string | null;
  submitted_at: string;
  is_late: boolean;
  score: number | null;
  feedback: string | null;
};

export default async function SubmitPage() {
  const me = await requireProfile();
  if (me.role === "teacher") redirect("/quan-tri/bai-tap");

  const supabase = await createClient();
  const [{ data: aData }, { data: sData }] = await Promise.all([
    supabase.from("assignments").select("id, title, description, due_at, allow_late, allowed_types, max_score").order("due_at", { ascending: false }),
    supabase.from("submissions").select("id, assignment_id, file_name, file_size, link_url, submitted_at, is_late, score, feedback").eq("student_id", me.id),
  ]);
  const assignments = (aData ?? []) as Assignment[];
  const subs = new Map(((sData ?? []) as Submission[]).map((s) => [s.assignment_id, s]));
  const now = Date.now();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Nộp bài thực hành</h1>
      <p className="mt-1 text-slate-600">Lớp {me.classes?.name ?? "—"}</p>

      {assignments.length === 0 && (
        <div className="panel mt-6 text-slate-600">Thầy/cô chưa giao bài nào. Em quay lại sau nhé.</div>
      )}

      <div className="mt-6 space-y-5">
        {assignments.map((a) => {
          const s = subs.get(a.id);
          const closed = now > new Date(a.due_at).getTime() && !a.allow_late;
          const badge = s
            ? { t: s.is_late ? "Đã nộp (trễ)" : "Đã nộp", c: "bg-green-100 text-green-700" }
            : closed
              ? { t: "Quá hạn", c: "bg-red-100 text-red-700" }
              : { t: "Chưa nộp", c: "bg-amber-100 text-amber-700" };

          return (
            <article key={a.id} className="panel">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-brand-900">{a.title}</h2>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.c}`}>{badge.t}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Hạn nộp: <b>{fmtDateTime(a.due_at)}</b>
                {a.allow_late && " · được nộp trễ"}
              </p>
              {a.description && <p className="mt-3 whitespace-pre-line">{a.description}</p>}
              <p className="mt-3 flex flex-wrap gap-1.5 text-xs">
                {a.allowed_types.map((t) => (
                  <span key={t} className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">
                    {TYPE_LABELS[t as AssignmentType] ?? t}
                  </span>
                ))}
              </p>

              {s && (
                <div className="mt-4 rounded-xl border border-brand-100 p-3 text-sm">
                  <p>
                    Bài đã nộp lúc {fmtDateTime(s.submitted_at)}:{" "}
                    <Link href={`/api/submissions/${s.id}/file`} target="_blank" className="font-semibold text-brand-600 underline">
                      {s.link_url ? "Mở link đã nộp" : `${s.file_name} (${formatSize(s.file_size)})`}
                    </Link>
                  </p>
                  {s.score !== null ? (
                    <p className="mt-2">
                      Điểm: <b className="text-lg text-brand-700">{fmtScore(s.score)}</b> / {fmtScore(a.max_score)}
                    </p>
                  ) : (
                    <p className="mt-2 text-slate-500">Chưa có điểm.</p>
                  )}
                  {s.feedback && <p className="mt-1 rounded-lg bg-sun-400/20 p-2">Nhận xét: {s.feedback}</p>}
                </div>
              )}

              {closed ? (
                !s && <p className="mt-4 text-sm text-red-700">Đã hết hạn nộp bài này.</p>
              ) : (
                <SubmitForm assignmentId={a.id} allowedTypes={a.allowed_types} hasSubmission={!!s} />
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
