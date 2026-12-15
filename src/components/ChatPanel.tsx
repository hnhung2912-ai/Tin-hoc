"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RichText from "@/lib/richtext";

type Msg = { role: "user" | "assistant"; text: string; lessons?: { id: string; title: string }[]; error?: boolean };

const SUGGEST = ["CPU và RAM khác nhau thế nào?", "Làm sao để căn lề văn bản trong Word?", "Mật khẩu mạnh cần có gì?"];

export default function ChatPanel({ tall }: { tall?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy]);

  async function send(raw?: string) {
    const q = (raw ?? text).trim();
    if (!q || busy) return;
    setText("");
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history: msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Trợ lý đang gặp sự cố, em thử lại nhé.");
      setMsgs([...next, { role: "assistant", text: data.answer, lessons: data.lessons }]);
      setRemaining(data.remaining);
    } catch (e) {
      setMsgs([...next, { role: "assistant", text: e instanceof Error ? e.message : "Có lỗi xảy ra.", error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className={`overflow-y-auto rounded-2xl bg-brand-50/60 p-3 ${tall ? "h-[60vh] min-h-80" : "h-72"}`} aria-live="polite" aria-label="Cuộc trò chuyện">
        {msgs.length === 0 && (
          <div>
            <p className="rounded-2xl bg-white p-3 text-sm shadow-sm">Chào em! Trợ lý có thể giải thích kiến thức Tin học và gợi ý khi em làm bài thực hành. Em muốn hỏi gì nào?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGEST.map((s) => (
                <button key={s} type="button" className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-sm text-brand-700 hover:bg-brand-50" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        <ul className="space-y-3">
          {msgs.map((m, i) => (
            <li key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${m.role === "user" ? "bg-brand-500 text-white" : m.error ? "bg-red-50 text-red-800" : "bg-white text-ink"}`}>
                {m.role === "user" ? <p className="whitespace-pre-line">{m.text}</p> : <RichText text={m.text} />}
                {m.lessons && m.lessons.length > 0 && (
                  <p className="mt-2 border-t border-brand-100 pt-2 text-xs">
                    Xem thêm:{" "}
                    {m.lessons.map((l, k) => (
                      <span key={l.id}>
                        {k > 0 && " · "}
                        <Link href={`/kien-thuc/${l.id}`} className="font-semibold text-brand-600 underline">{l.title}</Link>
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </li>
          ))}
          {busy && (
            <li className="flex justify-start">
              <div className="rounded-2xl bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-sm">Trợ lý đang soạn câu trả lời…</div>
            </li>
          )}
        </ul>
        <div ref={bottom} />
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label htmlFor="chat-input" className="sr-only">Câu hỏi của em</label>
        <textarea
          id="chat-input"
          rows={2}
          maxLength={600}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Em muốn hỏi gì? (Enter để gửi)"
          className="input !py-2 text-sm"
        />
        <button className="btn-primary self-end" disabled={busy || !text.trim()}>Gửi</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        Trợ lý có thể trả lời chưa chính xác, em nên đối chiếu với bài học hoặc hỏi thầy/cô.{remaining !== null && ` Hôm nay em còn ${remaining} lượt hỏi.`}
      </p>
    </div>
  );
}
