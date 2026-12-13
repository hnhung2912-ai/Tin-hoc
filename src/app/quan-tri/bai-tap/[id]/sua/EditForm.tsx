"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ALL_TYPES, TYPE_LABELS } from "@/lib/files";

type Props = {
  id: string;
  className: string;
  submissionCount: number;
  initial: { title: string; description: string; dueAt: string; allowLate: boolean; types: string[]; maxScore: number };
};

/** Đổi ISO → giá trị cho ô datetime-local theo giờ máy của giáo viên */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function EditForm({ id, className, submissionCount, initial }: Props) {
  const router = useRouter();
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Tính ở trình duyệt để tránh lệch múi giờ giữa máy chủ và máy giáo viên
  useEffect(() => setDue(toLocalInput(initial.dueAt)), [initial.dueAt]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    if (!due) return setError("Hãy chọn hạn nộp.");
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/assignments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fd.get("title"),
          description: fd.get("description"),
          dueAt: new Date(due).toISOString(),
          allowLate: fd.get("allowLate") === "on",
          types: fd.getAll("type"),
          maxScore: Number(String(fd.get("maxScore")).replace(",", ".")),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
      router.push(`/quan-tri/bai-tap/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel space-y-4">
      <div>
        <label className="label" htmlFor="title">Tên bài thực hành</label>
        <input id="title" name="title" defaultValue={initial.title} className="input" maxLength={200} required />
      </div>
      <div>
        <label className="label" htmlFor="description">Yêu cầu (không bắt buộc)</label>
        <textarea id="description" name="description" rows={4} defaultValue={initial.description} maxLength={2000} className="input" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="label">Lớp</p>
          <p className="rounded-xl bg-brand-50 px-3.5 py-2.5">{className}</p>
          <p className="mt-1 text-xs text-slate-500">Không đổi được lớp. Muốn giao lớp khác, hãy giao bài mới.</p>
        </div>
        <div>
          <label className="label" htmlFor="due">Hạn nộp</label>
          <input id="due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="maxScore">Thang điểm</label>
          <input id="maxScore" name="maxScore" inputMode="decimal" defaultValue={String(initial.maxScore)} className="input" />
        </div>
      </div>

      <label className="flex items-center gap-2">
        <input type="checkbox" name="allowLate" defaultChecked={initial.allowLate} /> Cho phép nộp trễ (đánh dấu "trễ")
      </label>

      <fieldset>
        <legend className="label">Học sinh được nộp</legend>
        <div className="flex flex-wrap gap-3">
          {ALL_TYPES.map((t) => (
            <label key={t} className="flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2">
              <input type="checkbox" name="type" value={t} defaultChecked={initial.types.includes(t)} /> {TYPE_LABELS[t]}
            </label>
          ))}
        </div>
        {submissionCount > 0 && (
          <p className="mt-2 text-sm text-slate-600">
            Đã có {submissionCount} bài nộp. Đổi loại file chỉ áp dụng cho lần nộp sau, bài đã nộp vẫn giữ nguyên.
          </p>
        )}
      </fieldset>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? "Đang lưu…" : "Lưu thay đổi"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.push(`/quan-tri/bai-tap/${id}`)} disabled={busy}>Hủy</button>
      </div>
    </form>
  );
}
