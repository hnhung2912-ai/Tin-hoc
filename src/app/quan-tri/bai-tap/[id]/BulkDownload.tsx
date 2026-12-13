"use client";

import { useState } from "react";

export default function BulkDownload({ assignmentId, title }: { assignmentId: string; title: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run() {
    setBusy(true);
    setMsg("Đang chuẩn bị…");
    try {
      const res = await fetch(`/api/admin/assignments/${assignmentId}/bulk`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi");
      const files: { name: string; url: string }[] = data.files;
      const links: { name: string; url: string }[] = data.links;
      if (files.length === 0 && links.length === 0) {
        setMsg("Chưa có bài nộp nào để tải.");
        return;
      }

      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      for (let i = 0; i < files.length; i++) {
        setMsg(`Đang tải ${i + 1}/${files.length} bài…`);
        const r = await fetch(files[i].url);
        if (!r.ok) throw new Error(`Không tải được bài của ${files[i].name}`);
        zip.file(files[i].name, await r.blob());
      }
      if (links.length) zip.file("danh_sach_link.txt", links.map((l) => `${l.name}: ${l.url}`).join("\n"));

      setMsg("Đang nén…");
      const blob = await zip.generateAsync({ type: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, "_")}.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      setMsg("Đã tải xong.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button onClick={run} disabled={busy} className="btn-sun">{busy ? "Đang xử lý…" : "Tải tất cả bài (.zip)"}</button>
      {msg && <span className="text-sm text-slate-600" role="status">{msg}</span>}
    </div>
  );
}
