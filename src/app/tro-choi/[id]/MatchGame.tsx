"use client";

import { useEffect, useRef, useState } from "react";
import { shuffle } from "@/lib/text";
import { ResultCard, saveScore, type Saved } from "./shared";

export default function MatchGame({ gameId, pairs, preview }: { gameId: string; pairs: { a: string; b: string }[]; preview: boolean }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [left, setLeft] = useState<number[]>([]);
  const [right, setRight] = useState<number[]>([]);
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState(false);
  const [sec, setSec] = useState(0);
  const [res, setRes] = useState<Saved | null>(null);
  const t0 = useRef(0);

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => setSec(Math.floor((performance.now() - t0.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [phase]);

  function start() {
    const idx = pairs.map((_, i) => i);
    setLeft(shuffle(idx));
    setRight(shuffle(idx));
    setSelL(null);
    setSelR(null);
    setDone([]);
    setMistakes(0);
    setFlash(false);
    setSec(0);
    setRes(null);
    t0.current = performance.now();
    setPhase("play");
  }

  async function finish(m: number) {
    const ms = Math.round(performance.now() - t0.current);
    const score = Math.max(0, pairs.length * 100 - m * 25) + Math.max(0, 300 - Math.floor(ms / 1000) * 3);
    setPhase("done");
    setRes(await saveScore(gameId, score, ms, { mistakes: m }, preview));
  }

  function check(l: number | null, r: number | null) {
    if (l === null || r === null) return;
    if (l === r) {
      const nd = [...done, l];
      setDone(nd);
      setSelL(null);
      setSelR(null);
      if (nd.length === pairs.length) finish(mistakes);
    } else {
      setMistakes((m) => m + 1);
      setFlash(true);
      setTimeout(() => {
        setFlash(false);
        setSelL(null);
        setSelR(null);
      }, 700);
    }
  }

  if (phase === "intro")
    return (
      <div className="panel">
        <p>Nối mỗi thuật ngữ ở cột trái với định nghĩa đúng ở cột phải. Làm càng nhanh và càng ít nhầm, điểm càng cao.</p>
        <button className="btn-primary mt-4" onClick={start}>Bắt đầu</button>
      </div>
    );
  if (phase === "done" && res) return <ResultCard res={res} preview={preview} extra={`Số lần nối nhầm: ${mistakes}`} onAgain={start} />;

  const cls = (p: number, sel: number | null) =>
    done.includes(p)
      ? "border-green-600 bg-green-50 text-green-900"
      : sel === p
        ? flash ? "border-red-500 bg-red-50 text-red-900" : "border-brand-500 bg-brand-50"
        : "border-brand-200 bg-white hover:border-brand-500";

  return (
    <div>
      <div className="mb-3 flex justify-between text-sm font-semibold text-slate-600">
        <span>Đã nối {done.length}/{pairs.length}</span>
        <span>Nhầm: {mistakes}</span>
        <span>⏱ {sec}s</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ul className="space-y-2">
          {left.map((p) => (
            <li key={p}>
              <button type="button" disabled={done.includes(p)} aria-pressed={selL === p} onClick={() => !flash && (setSelL(p), check(p, selR))} className={`w-full rounded-xl border-2 px-3 py-3 text-left font-semibold ${cls(p, selL)}`}>
                {pairs[p].a}{done.includes(p) && " ✓"}
              </button>
            </li>
          ))}
        </ul>
        <ul className="space-y-2">
          {right.map((p) => (
            <li key={p}>
              <button type="button" disabled={done.includes(p)} aria-pressed={selR === p} onClick={() => !flash && (setSelR(p), check(selL, p))} className={`w-full rounded-xl border-2 px-3 py-3 text-left ${cls(p, selR)}`}>
                {pairs[p].b}{done.includes(p) && " ✓"}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p role="status" aria-live="polite" className="mt-3 h-6 text-sm text-red-700">{flash ? "Chưa khớp, em thử lại nhé." : ""}</p>
    </div>
  );
}
