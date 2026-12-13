"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type RowData = {
  studentId: string;
  code: string;
  name: string;
  submissionId: string | null;
  submittedAt: string | null;
  isLate: boolean;
  fileLabel: string | null;
  score: number | null;
  feedback: string | null;
};

export default function GradeRow({ row, maxScore }: { row: RowData; maxScore: number }) {
  const router = useRouter();
  const [score, setScore] = useState(row.score === null ? "" : String(row.score));
  const [feedback, setFeedback] = useState(row.feedback ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function save() {
    setState("saving");
    setMsg("");
    const res = await fetch("/api/admin/grade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId: row.submissionId,
        score: score.trim() === "" ? null : Number(score.replace(",", ".")),
        feedback,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setState("error");
      setMsg(data.error || "Lỗi");
      return;
    }
    setState("saved");
    router.refresh();
  }

  if (!row.submissionId)
    return (
      <>
        <td className="px-3 py-2 text-amber-700">Chưa nộp</td>
        <td className="px-3 py-2 text-slate-400">—</td>
        <td className="px-3 py-2 text-slate-400" colSpan={3}>—</td>
      </>
    );

  return (
    <>
      <td className="px-3 py-2 whitespace-nowrap">
        <span className="text-green-700">Đã nộp</span>
        {row.isLate && <span className="ml-1 rounded bg-red-100 px-1.5 text-xs text-red-700">trễ</span>}
        <div className="text-xs text-slate-500">{row.submittedAt}</div>
      </td>
      <td className="px-3 py-2">
        <a href={`/api/submissions/${row.submissionId}/file`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 underline">
          {row.fileLabel}
        </a>
      </td>
      <td className="px-3 py-2">
        <input
          value={score}
          onChange={(e) => {
            setScore(e.target.value);
            setState("idle");
          }}
          inputMode="decimal"
          aria-label={`Điểm của ${row.name}`}
          placeholder={`/${maxScore}`}
          className="input !w-20 !px-2 !py-1.5 text-center"
        />
      </td>
      <td className="px-3 py-2">
        <input
          value={feedback}
          onChange={(e) => {
            setFeedback(e.target.value);
            setState("idle");
          }}
          aria-label={`Nhận xét cho ${row.name}`}
          maxLength={1000}
          className="input !min-w-48 !px-2 !py-1.5"
        />
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        <button onClick={save} disabled={state === "saving"} className="btn-primary !px-3 !py-1.5 text-xs">
          {state === "saving" ? "…" : "Lưu"}
        </button>
        {state === "saved" && <span className="ml-2 text-xs text-green-700">Đã lưu</span>}
        {state === "error" && <span className="ml-2 text-xs text-red-700">{msg}</span>}
      </td>
    </>
  );
}
