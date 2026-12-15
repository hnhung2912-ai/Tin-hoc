"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { GAME_LABELS, parseCrossword, parseMatch, parseOrder, type GameType } from "@/lib/games";

export type GameInitial = { id: string; title: string; type: GameType; grade: number; topic: string; published: boolean; text: string; count: number; seconds: number };

const HELP: Record<Exclude<GameType, "quiz" | "link">, { label: string; placeholder: string; tip: string }> = {
  match: {
    label: "Các cặp ghép (mỗi dòng một cặp)",
    placeholder: "CPU | Bộ xử lý trung tâm của máy tính\nRAM | Bộ nhớ tạm, mất dữ liệu khi tắt máy\nỔ cứng | Nơi lưu dữ liệu lâu dài",
    tip: 'Dạng "Thuật ngữ | Định nghĩa", từ 3 đến 12 cặp.',
  },
  order: {
    label: "Các vòng chơi",
    placeholder: "Sắp xếp các bước lưu một tệp trong Word\nBấm File\nChọn Save As\nChọn thư mục lưu\nĐặt tên tệp\nBấm Save\n\nSắp xếp các bước chèn ảnh vào văn bản\nĐặt con trỏ tại vị trí cần chèn\nChọn thẻ Insert\nChọn Pictures\nChọn ảnh rồi bấm Insert",
    tip: "Dòng đầu của mỗi vòng là đề bài, các dòng sau là các bước theo ĐÚNG thứ tự (web sẽ tự xáo trộn khi chơi). Các vòng cách nhau một dòng trống. Mỗi vòng 3 đến 8 bước, tối đa 5 vòng.",
  },
  crossword: {
    label: "Ô chữ",
    placeholder: "Từ khóa: MẠNG\nThiết bị hiển thị hình ảnh | MÀN HÌNH\nBộ nhớ tạm của máy tính (viết tắt) | RAM\nThiết bị dùng để gõ chữ | BÀN PHÍM\nMột định dạng ảnh phổ biến | JPG",
    tip: 'Dòng đầu: "Từ khóa: ...". Mỗi dòng sau là "Gợi ý | Đáp án", số dòng đúng bằng số chữ cái của từ khóa. Đáp án ở dòng thứ i phải chứa chữ cái thứ i của từ khóa (ví dụ từ khóa MẠNG: dòng 1 chứa M, dòng 2 chứa A, dòng 3 chứa N, dòng 4 chứa G). Web tự kiểm tra và báo lỗi nếu chưa khớp.',
  },
};

export default function GameEditor({ initial }: { initial?: GameInitial }) {
  const router = useRouter();
  const editing = !!initial;
  const [type, setType] = useState<GameType>(initial?.type ?? "match");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [grade, setGrade] = useState(String(initial?.grade ?? 6));
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [published, setPublished] = useState(initial?.published ?? true);
  const [text, setText] = useState(initial?.text ?? "");
  const [count, setCount] = useState(String(initial?.count ?? 10));
  const [seconds, setSeconds] = useState(String(initial?.seconds ?? 20));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setError("");
    if (!title.trim()) return setError("Hãy nhập tên trò chơi.");
    let data: unknown;
    try {
      if (type === "quiz") {
        const c = Math.round(Number(count));
        const s = Math.round(Number(seconds));
        if (!(c >= 3 && c <= 30)) throw new Error("Số câu mỗi lượt phải từ 3 đến 30.");
        if (!(s >= 5 && s <= 60)) throw new Error("Thời gian mỗi câu phải từ 5 đến 60 giây.");
        data = { count: c, seconds: s };
      } else if (type === "match") data = parseMatch(text);
      else if (type === "order") data = parseOrder(text);
      else data = parseCrossword(text);
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Nội dung chưa đúng.");
    }

    setBusy(true);
    const supabase = createClient();
    const row = { title: title.trim(), type, grade: Number(grade), topic: topic.trim(), published, data };
    const { error: err } = editing ? await supabase.from("game_sets").update(row).eq("id", initial!.id) : await supabase.from("game_sets").insert(row);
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="type">Loại trò chơi</label>
            <select id="type" className="input" value={type} disabled={editing} onChange={(e) => { setType(e.target.value as GameType); setText(""); }}>
              {(Object.keys(GAME_LABELS) as GameType[]).filter((t) => t !== "link").map((t) => (
                <option key={t} value={t}>{GAME_LABELS[t]}</option>
              ))}
            </select>
            {editing && <p className="mt-1 text-xs text-slate-500">Không đổi được loại khi sửa.</p>}
          </div>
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
          <div>
            <label className="label" htmlFor="topic">Chủ đề {type === "quiz" && "(chỉ lấy câu hỏi đúng chủ đề này; để trống thì lấy cả khối)"}</label>
            <input id="topic" className="input" maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
        </div>
      </section>

      <section className="panel space-y-3">
        {type === "quiz" ? (
          <>
            <p className="text-slate-700">Trò này tự lấy ngẫu nhiên câu hỏi từ <b>Ngân hàng câu hỏi</b> theo khối{topic ? " và chủ đề" : ""} ở trên, nên không cần nhập nội dung ở đây.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="cnt">Số câu mỗi lượt chơi</label>
                <input id="cnt" className="input" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="sec">Thời gian mỗi câu (giây)</label>
                <input id="sec" className="input" inputMode="numeric" value={seconds} onChange={(e) => setSeconds(e.target.value)} />
              </div>
            </div>
          </>
        ) : (
          <>
            <label className="label" htmlFor="body">{HELP[type as Exclude<GameType, "quiz" | "link">].label}</label>
            <textarea id="body" rows={12} className="input font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={HELP[type as Exclude<GameType, "quiz" | "link">].placeholder} />
            <p className="text-sm text-slate-600">{HELP[type as Exclude<GameType, "quiz" | "link">].tip}</p>
          </>
        )}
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
