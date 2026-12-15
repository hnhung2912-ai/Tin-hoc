"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { platformOf, safeUrl } from "@/lib/games";

export type LinkInitial = { id: string; title: string; grade: number; topic: string; published: boolean; url: string; note: string };

export default function LinkGameEditor({ initial }: { initial?: LinkInitial }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [grade, setGrade] = useState(String(initial?.grade ?? 6));
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [published, setPublished] = useState(initial?.published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const clean = safeUrl(url);
  const platform = clean ? platformOf(clean) : "";

  async function save() {
    setError("");
    if (!title.trim()) return setError("Hãy nhập tên trò chơi.");
    if (!clean) return setError("Hãy dán đường link bắt đầu bằng https://");
    setBusy(true);
    const supabase = createClient();
    const row = { title: title.trim(), type: "link", grade: Number(grade), topic: topic.trim(), published, url: clean, data: { note: note.trim().slice(0, 500) } };
    const { error: err } = initial ? await supabase.from("game_sets").update(row).eq("id", initial.id) : await supabase.from("game_sets").insert(row);
    if (err) {
      setBusy(false);
      return setError("Không lưu được: " + err.message);
    }
    router.push("/quan-tri/tro-choi");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-4">
        <div>
          <label className="label" htmlFor="url">Đường link trò chơi</label>
          <input id="url" className="input" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://wordwall.net/vi/resource/..." />
          {url && (
            <p role="status" className={`mt-1 text-sm ${clean ? "text-green-700" : "text-red-700"}`}>
              {clean ? `Nhận diện: ${platform}` : "Link chưa hợp lệ (phải bắt đầu bằng https://)"}
            </p>
          )}
          <p className="mt-2 text-sm text-slate-600">
            Tạo trò chơi trên Wordwall, Quizizz, Kahoot, Blooket, LearningApps, Baamboozle... rồi dán link chia sẻ vào đây. Hãy dùng link mà <b>không cần đăng nhập vẫn mở được</b>, và thử mở bằng cửa sổ ẩn danh để chắc chắn.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="title">Tên trò chơi</label>
            <input id="title" className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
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
          <div className="sm:col-span-2">
            <label className="label" htmlFor="note">Hướng dẫn cho học sinh (không bắt buộc)</label>
            <textarea id="note" rows={3} className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: Chơi tối thiểu 2 lượt, nhập tên thật của em khi được hỏi." />
          </div>
        </div>
      </section>

      <section className="panel space-y-3">
        <label className="flex items-center gap-2 font-medium">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Cho học sinh chơi (bỏ tick để lưu nháp)
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary" onClick={save} disabled={busy}>{busy ? "Đang lưu…" : "Lưu trò chơi"}</button>
          <button className="btn-ghost" onClick={() => router.push("/quan-tri/tro-choi")} disabled={busy}>Hủy</button>
        </div>
      </section>
    </div>
  );
}
