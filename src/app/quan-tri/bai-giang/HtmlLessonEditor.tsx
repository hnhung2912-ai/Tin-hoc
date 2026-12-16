"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_HTML_BYTES } from "@/lib/html-lesson";
import { formatSize } from "@/lib/files";

export type HtmlLessonInitial = { id: string; title: string; grade: number; topic: string; description: string; published: boolean; size_bytes: number };

export default function HtmlLessonEditor({ initial }: { initial?: HtmlLessonInitial }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [grade, setGrade] = useState(String(initial?.grade ?? 7));
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [published, setPublished] = useState(initial?.published ?? true);
  const [html, setHtml] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(f: File | undefined) {
    setError("");
    if (!f) return;
    if (!/\.html?$/i.test(f.name)) return setError("Hãy chọn file có đuôi .html hoặc .htm.");
    if (f.size > MAX_HTML_BYTES) return setError(`File quá lớn (${formatSize(f.size)}), tối đa ${formatSize(MAX_HTML_BYTES)}. Hãy nén ảnh hoặc bỏ bớt dữ liệu nhúng.`);
    const text = await f.text();
    setHtml(text);
    setFileInfo(`${f.name} · ${formatSize(f.size)}`);
    if (!title.trim()) {
      const m = text.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      if (m) setTitle(m[1].trim());
    }
  }

  async function save() {
    setError("");
    if (!title.trim()) return setError("Hãy nhập tên bài giảng.");
    if (!initial && html === null) return setError("Hãy chọn file HTML của bài giảng.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/html-lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: initial?.id, title, grade: Number(grade), topic, description, published, ...(html !== null ? { html } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Không lưu được.");
      router.push("/quan-tri/bai-giang");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-3">
        <h2 className="label !mb-0">File bài giảng (.html)</h2>
        <p className="text-sm text-slate-600">
          Chọn <b>một file HTML duy nhất</b> (CSS và JavaScript nằm trong file; ảnh nhỏ nhúng sẵn dạng base64). Tối đa {formatSize(MAX_HTML_BYTES)}.
          {initial && ` Hiện đang dùng file ${formatSize(initial.size_bytes)}; chỉ chọn file mới khi muốn thay.`}
        </p>
        <input type="file" accept=".html,.htm,text/html" aria-label="Chọn file HTML bài giảng" className="input !py-2" onChange={(e) => pick(e.target.files?.[0])} />
        {fileInfo && <p className="text-sm font-semibold text-green-700">Đã chọn: {fileInfo}</p>}
      </section>

      <section className="panel space-y-4">
        <div>
          <label className="label" htmlFor="title">Tên bài giảng</label>
          <input id="title" className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="grade">Khối lớp</label>
            <select id="grade" className="input" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {[6, 7, 8, 9].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="topic">Chủ đề (không bắt buộc)</label>
            <input id="topic" className="input" maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="desc">Giới thiệu ngắn (không bắt buộc)</label>
          <textarea id="desc" rows={3} maxLength={1000} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </section>

      <section className="panel space-y-3">
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Cho học sinh học (bỏ tick để lưu nháp)
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "Đang lưu…" : "Lưu bài giảng"}</button>
          <button className="btn-ghost" onClick={() => router.push("/quan-tri/bai-giang")} disabled={busy}>Hủy</button>
        </div>
      </section>
    </div>
  );
}
