"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ALL_TYPES, TYPE_LABELS } from "@/lib/files";

export default function CreateForm({ classes }: { classes: { id: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setOk("");
    const fd = new FormData(e.currentTarget);
    const due = String(fd.get("due") ?? "");
    if (!due) return setError("Hãy chọn hạn nộp.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fd.get("title"),
          description: fd.get("description"),
          classIds: fd.getAll("classId"),
          // datetime-local theo giờ máy của giáo viên → đổi sang giờ chuẩn
          dueAt: new Date(due).toISOString(),
          allowLate: fd.get("allowLate") === "on",
          types: fd.getAll("type"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOk(`Đã giao bài cho ${data.count} lớp.`);
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button className="btn-primary" onClick={() => setOpen(true)}>
        + Giao bài mới
      </button>
    );

  return (
    <form onSubmit={onSubmit} className="panel space-y-4">
      <h2 className="text-lg font-bold">Giao bài mới</h2>
      <div>
        <label className="label" htmlFor="title">Tên bài thực hành</label>
        <input id="title" name="title" className="input" maxLength={200} required />
      </div>
      <div>
        <label className="label" htmlFor="description">Yêu cầu (không bắt buộc)</label>
        <textarea id="description" name="description" rows={3} maxLength={2000} className="input" />
      </div>
      <fieldset>
        <legend className="label">Giao cho lớp</legend>
        {classes.length === 0 ? (
          <p className="text-sm text-slate-600">Chưa có lớp nào. Hãy nhập danh sách học sinh trước.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {classes.map((c) => (
              <label key={c.id} className="flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2">
                <input type="checkbox" name="classId" value={c.id} /> {c.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="due">Hạn nộp</label>
          <input id="due" name="due" type="datetime-local" className="input" required />
        </div>
        <label className="flex items-center gap-2 self-end pb-2.5">
          <input type="checkbox" name="allowLate" /> Cho phép nộp trễ (đánh dấu "trễ")
        </label>
      </div>
      <fieldset>
        <legend className="label">Học sinh được nộp</legend>
        <div className="flex flex-wrap gap-3">
          {ALL_TYPES.map((t) => (
            <label key={t} className="flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2">
              <input type="checkbox" name="type" value={t} defaultChecked /> {TYPE_LABELS[t]}
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {ok && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{ok}</p>}

      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? "Đang tạo…" : "Giao bài"}</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Đóng</button>
      </div>
    </form>
  );
}
