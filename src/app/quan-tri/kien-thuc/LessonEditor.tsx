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
  questions: QuizQ[];
  files: ExistingFile[];
};
export type QuizQ = { question: string; options: string[]; correct: number; explanation: string };
const LETTERS = ["A", "B", "C", "D"];
const emptyQ = (): QuizQ => ({ question: "", options: ["", "", "", ""], correct: 0, explanation: "" });
const pad4 = (o: string[]) => [...o, "", "", "", ""].slice(0, 4);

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
  const [qs, setQs] = useState<QuizQ[]>((initial?.questions ?? []).map((q) => ({ ...q, options: pad4(q.options) })));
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

  function setQ(i: number, patch: Partial<QuizQ>) {
    setQs((list) => list.map((q, n) => (n === i ? { ...q, ...patch } : q)));
  }
  function setOpt(i: number, k: number, value: string) {
    setQs((list) => list.map((q, n) => (n === i ? { ...q, options: q.options.map((o, m) => (m === k ? value : o)) } : q)));
  }

  /** Kiểm tra và chuyển các câu hỏi sang dạng lưu: bỏ ô đáp án trống, tính lại vị trí đáp án đúng */
  function parseQuestions() {
    if (qs.length > 30) throw new Error("Tối đa 30 câu hỏi cho mỗi bài.");
    return qs.map((q, i) => {
      const text = q.question.trim();
      if (!text) throw new Error(`Câu ${i + 1}: chưa nhập nội dung câu hỏi.`);
      const kept: { t: string; ok: boolean }[] = [];
      q.options.forEach((o, k) => {
        if (o.trim()) kept.push({ t: o.trim().slice(0, 200), ok: k === q.correct });
      });
      if (kept.length < 2) throw new Error(`Câu ${i + 1}: cần ít nhất 2 đáp án.`);
      const correct = kept.findIndex((k) => k.ok);
      if (correct < 0) throw new Error(`Câu ${i + 1}: ô được chọn là đáp án đúng đang để trống.`);
      return { question: text.slice(0, 400), options: kept.map((k) => k.t), correct_index: correct, explanation: q.explanation.trim().slice(0, 400) };
    });
  }

  async function save() {
    setError("");
    setStatus("");
    if (!title.trim()) return setError("Hãy nhập tên bài học.");
    let questions: ReturnType<typeof parseQuestions>;
    try {
      questions = parseQuestions();
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Câu hỏi chưa đúng.");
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

      setStatus("Đang lưu câu hỏi…");
      const { error: dErr } = await supabase.from("lesson_questions").delete().eq("lesson_id", id);
      if (dErr) throw new Error("Không cập nhật được câu hỏi: " + dErr.message);
      if (questions.length) {
        const { error: iErr } = await supabase
          .from("lesson_questions")
          .insert(questions.map((q, i) => ({ lesson_id: id, ...q, position: i })));
        if (iErr) throw new Error("Không lưu được câu hỏi: " + iErr.message);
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

      <section className="panel space-y-4">
        <div>
          <h2 className="label !mb-0">Câu hỏi nhanh (trắc nghiệm)</h2>
          <p className="mt-1 text-sm text-slate-600">
            Học sinh làm sau khi đọc bài, biết đúng sai ngay. Mỗi câu có 2 đến 4 đáp án, chọn nút tròn ở đáp án đúng. Ô đáp án nào không dùng thì để trống.
          </p>
        </div>

        {qs.map((q, i) => (
          <fieldset key={i} className="rounded-2xl border border-brand-200 p-4">
            <legend className="px-2 font-bold text-brand-700">Câu {i + 1}</legend>
            <label htmlFor={`q-${i}`} className="sr-only">Nội dung câu {i + 1}</label>
            <textarea
              id={`q-${i}`}
              rows={2}
              maxLength={400}
              className="input"
              placeholder="Nội dung câu hỏi"
              value={q.question}
              onChange={(e) => setQ(i, { question: e.target.value })}
            />
            <div className="mt-3 space-y-2">
              {q.options.map((o, k) => (
                <div key={k} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${i}`}
                    checked={q.correct === k}
                    onChange={() => setQ(i, { correct: k })}
                    aria-label={`Chọn đáp án ${LETTERS[k]} là đáp án đúng của câu ${i + 1}`}
                    className="h-5 w-5 shrink-0"
                  />
                  <span className="w-5 font-bold text-slate-600">{LETTERS[k]}.</span>
                  <input
                    className="input !py-2"
                    maxLength={200}
                    value={o}
                    onChange={(e) => setOpt(i, k, e.target.value)}
                    aria-label={`Đáp án ${LETTERS[k]} của câu ${i + 1}`}
                    placeholder={k < 2 ? "Đáp án" : "Đáp án (có thể bỏ trống)"}
                  />
                </div>
              ))}
            </div>
            <label htmlFor={`ex-${i}`} className="sr-only">Giải thích câu {i + 1}</label>
            <input
              id={`ex-${i}`}
              className="input mt-3 !py-2"
              maxLength={400}
              placeholder="Giải thích ngắn khi học sinh trả lời (không bắt buộc)"
              value={q.explanation}
              onChange={(e) => setQ(i, { explanation: e.target.value })}
            />
            <button type="button" className="mt-3 text-sm text-red-700 underline" onClick={() => setQs((l) => l.filter((_, n) => n !== i))}>
              Xóa câu này
            </button>
          </fieldset>
        ))}

        <button type="button" className="btn-ghost" onClick={() => setQs((l) => [...l, emptyQ()])} disabled={qs.length >= 30}>
          + Thêm câu hỏi
        </button>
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
