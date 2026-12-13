"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BUCKET, KIND_INFO, acceptAttr, extOf, fileTypeHint, kindOfExt, maxBytes } from "@/lib/files";

export default function SubmitForm({
  assignmentId,
  allowedTypes,
  hasSubmission,
}: {
  assignmentId: string;
  allowedTypes: string[];
  hasSubmission: boolean;
}) {
  const router = useRouter();
  const canFile = allowedTypes.some((t) => t in KIND_INFO);
  const canLink = allowedTypes.includes("link");
  const [mode, setMode] = useState<"file" | "link">(canFile ? "file" : "link");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
    return data;
  }

  async function submit() {
    setError("");
    setDone("");
    try {
      if (mode === "file") {
        if (!file) return setError("Em hãy chọn file trước.");
        const kind = kindOfExt(extOf(file.name));
        if (!kind || !allowedTypes.includes(kind)) return setError("Loại file này không được nhận. Em xem phần gợi ý bên dưới.");
        if (file.size > maxBytes(kind)) return setError(`File quá lớn (tối đa ${KIND_INFO[kind].maxMB} MB). Với video, em hãy đưa lên YouTube/Drive rồi nộp link.`);
      } else if (!/^https:\/\//i.test(link.trim())) {
        return setError("Link phải bắt đầu bằng https://");
      }

      setBusy(true);
      if (mode === "file" && file) {
        const { path, token } = await post("/api/submissions/upload-url", { assignmentId, fileName: file.name, fileSize: file.size });
        const supabase = createClient();
        const { error: upErr } = await supabase.storage.from(BUCKET).uploadToSignedUrl(path, token, file);
        if (upErr) throw new Error("Tải file lên không thành công: " + upErr.message);
        const r = await post("/api/submissions", { assignmentId, filePath: path, fileName: file.name });
        setDone(r.late ? "Đã nộp bài (nộp trễ)." : "Đã nộp bài thành công!");
      } else {
        const r = await post("/api/submissions", { assignmentId, linkUrl: link.trim() });
        setDone(r.late ? "Đã nộp link (nộp trễ)." : "Đã nộp link thành công!");
      }
      setFile(null);
      setLink("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl bg-brand-50 p-4">
      {canFile && canLink && (
        <div className="mb-3 flex gap-2" role="tablist">
          {(["file", "link"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${mode === m ? "bg-brand-500 text-white" : "bg-white text-brand-700"}`}
            >
              {m === "file" ? "Nộp file" : "Nộp link"}
            </button>
          ))}
        </div>
      )}

      {mode === "file" ? (
        <>
          <input
            type="file"
            accept={acceptAttr(allowedTypes)}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="input !py-2"
            aria-label="Chọn file bài làm"
          />
          <p className="mt-2 text-sm text-slate-600">Nhận: {fileTypeHint(allowedTypes)}.</p>
        </>
      ) : (
        <>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://..."
            className="input"
            aria-label="Dán link bài làm"
          />
          <p className="mt-2 text-sm text-slate-600">Dán link YouTube hoặc Google Drive (nhớ mở quyền cho thầy/cô xem).</p>
        </>
      )}

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</p>}
      {done && <p role="status" className="mt-3 rounded-lg bg-green-50 p-2.5 text-sm text-green-700">{done}</p>}

      <button type="button" onClick={submit} disabled={busy} className="btn-primary mt-3">
        {busy ? "Đang nộp, em chờ chút…" : hasSubmission ? "Nộp lại" : "Nộp bài"}
      </button>
      {hasSubmission && <p className="mt-2 text-xs text-slate-500">Nộp lại sẽ thay bài cũ và bài sẽ được chấm lại.</p>}
    </div>
  );
}
