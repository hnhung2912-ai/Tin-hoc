"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { extOf, formatSize, kindOfExt, maxBytes, safeName, KIND_INFO } from "@/lib/files";

export type ExistingFile = { id: string; file_path: string; file_name: string; file_size: number | null };
export type EditorInitial = {
  id: string;
  title: string;
  grade: number;
  topic: string;
  summary: string;
  content: string;
  published: boolean;
  cards: { front: string; back: string }[];
  files: ExistingFile[];
};

const BUCKET = "knowledge";
const ACCEPT = Object.values(KIND_INFO)
  .flatMap((k) => k.exts.map((e) => "." + e))
  .join(",");

export default function LessonEditor({ initial, topics }: { initial?: EditorInitial; topics: string[] }) {
  const router = useRouter();
  const [lessonId, setLessonId] = useState<string | null>(initial?.id ?? null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [grade, setGrade] = useState(String(initial?.grade ?? 6));
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [cardsText, setCardsText] = useState((initial?.cards ?? []).map((c) => `${c.front} | ${c.back}`).join("\n"));
  const [published, setPublished] = useState(initial?.published ?? true);
  const [existing, setExisting] = useState<ExistingFile[]>(initial?.files ?? []);
  const [pending, setPending] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError("");
    const ok: File[] = [];
    for (const f of Array.from(list)) {
      const kind = kindOfExt(extOf(f.name));
      if (!kind) {
        setError(`File "${f.name}" không đúng loại được nhận (Word, PowerPoint, Excel, PDF, ảnh, video).`);
        continue;
      }
      if (f.size > maxBytes(kind)) {
        setError(`File "${f.name}" quá lớn (tối đa ${KIND_INFO[kind].maxMB} MB).`);
        continue;
      }
      ok.push(f);
    }
    setPending((p) => [...p, ...ok]);
  }

  function parseCards() {
    const cards: { front: string; back: string }[] = [];
    const lines = cardsText.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const idx = line.indexOf("|");
      const front = idx < 0 ? "" : line.slice(0, idx).trim();
      const back = idx < 0 ? "" : line.slice(idx + 1).trim();
      if (!front || !back) throw new Error(`Thẻ ghi nhớ dòng ${i + 1} chưa đúng dạng "Mặt trước | Mặt sau".`);
      if (front.length > 300 || back.length > 600) throw new Error(`Thẻ ghi nhớ dòng ${i + 1} quá dài.`);
      cards.push({ front, back });
    }
    if (cards.length > 200) throw new Error("Tối đa 200 thẻ cho mỗi bài.");
    return cards;
  }

  async function save() {
    setError("");
    setStatus("");
    if (!title.trim()) return setError("Hãy nhập tên bài học.");
    let cards: { front: string; back: string }[];
    try {
      cards = parseCards();
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Thẻ ghi nhớ chưa đúng.");
    }

    setBusy(true);
    const supabase = createClient();
    try {
      setStatus("Đang lưu bài…");
      const payload = {
        title: title.trim(),
        grade: Number(grade),
        topic: topic.trim(),
        summary: summary.trim(),
        content,
        published,
        updated_at: new Date().toISOString(),
      };
      let id = lessonId;
      if (id) {
        const { error: e } = await supabase.from("lessons").update(payload).eq("id", id);
        if (e) throw new Error("Không lưu được bài: " + e.message);
      } else {
        const { data, error: e } = await supabase.from("lessons").insert(payload).select("id").single();
        if (e || !data) throw new Error("Không lưu được bài: " + (e?.message ?? ""));
        id = data.id as string;
        setLessonId(id);
      }

      setStatus("Đang lưu thẻ ghi nhớ…");
      const { error: dErr } = await supabase.from("flashcards").delete().eq("lesson_id", id);
      if (dErr) throw new Error("Không cập nhật được thẻ: " + dErr.message);
      if (cards.length) {
        const { error: iErr } = await supabase
          .from("flashcards")
          .insert(cards.map((c, i) => ({ lesson_id: id, front: c.front, back: c.back, position: i })));
        if (iErr) throw new Error("Không lưu được thẻ: " + iErr.message);
      }

      const left = [...pending];
      for (let n = 0; n < pending.length; n++) {
        const f = pending[n];
        setStatus(`Đang tải file ${n + 1}/${pending.length}…`);
        const kind = kindOfExt(extOf(f.name));
        const path = `${id}/${Date.now()}_${safeName(f.name)}`;
        const { error: uErr } = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type || undefined });
        if (uErr) {
          setPending(left);
          throw new Error(`Không tải được "${f.name}": ${uErr.message}`);
        }
        const { data: row, error: rErr } = await supabase
          .from("lesson_files")
          .insert({ lesson_id: id, file_path: path, file_name: f.name.slice(0, 200), file_size: f.size, is_image: kind === "image", is_video: kind === "video" })
          .select("id")
          .single();
        if (rErr || !row) {
          await supabase.storage.from(BUCKET).remove([path]);
          setPending(left);
          throw new Error(`Không ghi nhận được file "${f.name}": ${rErr?.message ?? ""}`);
        }
        setExisting((x) => [...x, { id: row.id as string, file_path: path, file_name: f.name, file_size: f.size }]);
        left.shift();
      }
      setPending([]);
      router.push("/quan-tri/kien-thuc");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
      setStatus("");
      setBusy(false);
    }
  }

  async function removeExisting(f: ExistingFile) {
    if (!confirm(`Xóa file "${f.file_name}"?`)) return;
    const supabase = createClient();
    await supabase.storage.from(BUCKET).remove([f.file_path]);
    const { error: e } = await supabase.from("lesson_files").delete().eq("id", f.id);
    if (e) return setError("Không xóa được file: " + e.message);
    setExisting((x) => x.filter((y) => y.id !== f.id));
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-4">
        <div>
          <label htmlFor="title" className="label">Tên bài học</label>
          <input id="title" className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="grade" className="label">Khối lớp</label>
            <select id="grade" className="input" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {[6, 7, 8, 9].map((g) => (
                <option key={g} value={g}>Lớp {g}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="topic" className="label">Chủ đề</label>
            <input id="topic" className="input" list="topics" maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ví dụ: Chủ đề 1. Máy tính và cộng đồng" />
            <datalist id="topics">
              {topics.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
        </div>
        <div>
          <label htmlFor="summary" className="label">Ý chính (tóm tắt ngắn, hiện ở danh sách và đầu bài)</label>
          <textarea id="summary" rows={3} maxLength={400} className="input" value={summary} onChange={(e) => setSummary(e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">{summary.length}/400 ký tự</p>
        </div>
      </section>

      <section className="panel space-y-3">
        <label htmlFor="content" className="label">Nội dung bài</label>
        <textarea id="content" rows={14} className="input font-mono text-sm" value={content} onChange={(e) => setContent(e.target.value)} />
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer font-semibold text-brand-700">Cách trình bày nội dung</summary>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-brand-50 p-3 text-xs">{`## Tiêu đề lớn
### Tiêu đề nhỏ
Đoạn văn bình thường, có **chữ in đậm** và \`thuật ngữ\`.

- Gạch đầu dòng thứ nhất
- Gạch đầu dòng thứ hai

1. Bước một
2. Bước hai`}</pre>
        </details>
      </section>

      <section className="panel space-y-3">
        <label htmlFor="cards" className="label">Thẻ ghi nhớ (mỗi dòng một thẻ)</label>
        <textarea
          id="cards"
          rows={7}
          className="input font-mono text-sm"
          value={cardsText}
          onChange={(e) => setCardsText(e.target.value)}
          placeholder={"CPU là gì? | Bộ xử lý trung tâm, \"bộ não\" của máy tính\nRAM dùng để làm gì? | Lưu tạm dữ liệu đang được xử lý"}
        />
        <p className="text-xs text-slate-500">Dạng: <code>Mặt trước | Mặt sau</code>. Để trống nếu bài này không cần thẻ.</p>
      </section>

      <section className="panel space-y-3">
        <h2 className="label !mb-0">Hình minh họa và tài liệu đính kèm</h2>
        <p className="text-sm text-slate-600">Ảnh sẽ hiện thành hình minh họa, video phát ngay trong bài, các file khác (Word, PowerPoint, Excel, PDF) thành mục tải về.</p>
        {existing.length > 0 && (
          <ul className="space-y-2">
            {existing.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-brand-100 px-3 py-2 text-sm">
                <span className="truncate">📎 {f.file_name} <span className="text-slate-500">{formatSize(f.file_size)}</span></span>
                <button type="button" className="text-red-700 underline" onClick={() => removeExisting(f)}>Xóa</button>
              </li>
            ))}
          </ul>
        )}
        {pending.length > 0 && (
          <ul className="space-y-2">
            {pending.map((f, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-brand-50 px-3 py-2 text-sm">
                <span className="truncate">⬆ {f.name} <span className="text-slate-500">{formatSize(f.size)}</span> (chưa tải lên)</span>
                <button type="button" className="text-red-700 underline" onClick={() => setPending((p) => p.filter((_, j) => j !== i))}>Bỏ</button>
              </li>
            ))}
          </ul>
        )}
        <input
          type="file"
          multiple
          accept={ACCEPT}
          aria-label="Chọn file đính kèm"
          className="input !py-2"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </section>

      <section className="panel space-y-3">
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Đăng cho học sinh xem (bỏ tick để lưu nháp)
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {status && <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">{status}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={save} disabled={busy}>{busy ? "Đang lưu…" : "Lưu bài"}</button>
          <button type="button" className="btn-ghost" onClick={() => router.push("/quan-tri/kien-thuc")} disabled={busy}>Hủy</button>
        </div>
      </section>
    </div>
  );
}
