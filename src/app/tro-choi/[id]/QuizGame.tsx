"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Q = { id: string; question: string; options: { i: number; text: string }[] };
type Fb = { correct: boolean; correctIndex: number | null; explanation: string; points: number; chosen: number | null };
const L = ["A", "B", "C", "D"];

export default function QuizGame({ gameId, preview }: { gameId: string; preview: boolean }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [sessionId, setSessionId] = useState("");
  const [seconds, setSeconds] = useState(20);
  const [qs, setQs] = useState<Q[]>([]);
  const [n, setN] = useState(0);
  const [fb, setFb] = useState<Fb | null>(null);
  const [left, setLeft] = useState(0);
  const [score, setScore] = useState(0);
  const [right, setRight] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endAt = useRef(0);
  const answered = useRef(false);

  async function call(body: unknown) {
    const res = await fetch(`/api/games/${gameId}/quiz`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
    return data;
  }

  async function start() {
    setBusy(true);
    setError("");
    try {
      const d = await call({ action: "start" });
      setSessionId(d.sessionId);
      setSeconds(d.seconds);
      setQs(d.questions);
      setN(0);
      setScore(0);
      setRight(0);
      setFb(null);
      beginQuestion(d.seconds);
      setPhase("play");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  function beginQuestion(sec: number) {
    answered.current = false;
    endAt.current = performance.now() + sec * 1000;
    setLeft(sec);
  }

  async function answer(choice: number | null) {
    if (answered.current) return;
    answered.current = true;
    const elapsed = Math.min(seconds * 1000, Math.max(0, performance.now() - (endAt.current - seconds * 1000)));
    try {
      const d = await call({ action: "answer", sessionId, questionId: qs[n].id, choice, elapsedMs: Math.round(elapsed) });
      setFb({ ...d, chosen: choice });
      setScore(d.score);
      if (d.correct) setRight((r) => r + 1);
    } catch (e) {
      answered.current = false;
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    }
  }

  useEffect(() => {
    if (phase !== "play" || fb) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - performance.now()) / 1000));
      setLeft(s);
      if (s <= 0) answer(null);
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, fb, n]);

  function next() {
    if (n + 1 >= qs.length) return setPhase("done");
    setN(n + 1);
    setFb(null);
    beginQuestion(seconds);
  }

  if (phase === "intro")
    return (
      <div className="panel">
        <p>Trả lời thật nhanh và đúng: mỗi câu đúng được 100 điểm, trả lời càng sớm càng được cộng thêm (tối đa +50). Hết giờ coi như bỏ qua câu đó.</p>
        {preview && <p className="mt-3 rounded-lg bg-brand-50 p-2 text-sm">Chỉ tài khoản học sinh mới chơi được trò này.</p>}
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="btn-primary mt-4" onClick={start} disabled={busy || preview}>{busy ? "Đang tải câu hỏi…" : "Bắt đầu"}</button>
      </div>
    );

  if (phase === "done")
    return (
      <div className="panel text-center">
        <p className="text-sm font-semibold text-slate-600">Hoàn thành!</p>
        <p className="mt-1 text-5xl font-extrabold text-brand-700">{score}</p>
        <p className="text-slate-700">điểm · đúng {right}/{qs.length} câu</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button className="btn-primary" onClick={start} disabled={busy}>Chơi lại</button>
          <Link href="/tro-choi" className="btn-ghost">Về danh sách trò chơi</Link>
        </div>
      </div>
    );

  const q = qs[n];
  return (
    <div className="panel">
      <div className="flex items-center justify-between text-sm font-semibold text-slate-600">
        <span>Câu {n + 1}/{qs.length}</span>
        <span>Điểm: {score}</span>
        <span role="timer" className={`rounded-lg px-2.5 py-1 text-lg font-extrabold tabular-nums ${left <= 5 && !fb ? "bg-red-100 text-red-700" : "bg-brand-50 text-brand-700"}`}>{left}s</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50" aria-hidden>
        <div className="h-full bg-brand-500" style={{ width: `${(left / seconds) * 100}%`, transition: "width .25s linear" }} />
      </div>
      <p className="mt-4 text-lg font-bold text-brand-900">{q.question}</p>
      <ul className="mt-3 space-y-2">
        {q.options.map((o, k) => {
          const state = !fb ? "idle" : o.i === fb.correctIndex ? "right" : o.i === fb.chosen ? "wrong" : "dim";
          const cls = state === "right" ? "border-green-600 bg-green-50 text-green-900" : state === "wrong" ? "border-red-500 bg-red-50 text-red-900" : state === "dim" ? "border-brand-100 text-slate-400" : "border-brand-200 bg-white hover:border-brand-500";
          return (
            <li key={o.i}>
              <button type="button" disabled={!!fb} onClick={() => answer(o.i)} className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left ${cls}`}>
                <span className="font-extrabold">{L[k]}.</span><span className="flex-1">{o.text}</span>
                {state === "right" && <span className="font-bold">✓</span>}
                {state === "wrong" && <span className="font-bold">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div role="status" aria-live="polite">
        {fb && (
          <div className="mt-4 rounded-xl bg-brand-50 p-3">
            <p className="font-bold">{fb.correct ? `Chính xác! +${fb.points} điểm` : fb.chosen === null ? "Hết giờ!" : "Chưa đúng."}</p>
            {fb.explanation && <p className="mt-1 text-slate-700">{fb.explanation}</p>}
          </div>
        )}
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {fb && <button className="btn-primary mt-4" onClick={next} autoFocus>{n + 1 < qs.length ? "Câu tiếp theo →" : "Xem kết quả"}</button>}
    </div>
  );
}
