"use client";

import { useRef, useState } from "react";
import { shuffle } from "@/lib/text";
import { ResultCard, saveScore, type Saved } from "./shared";

type Round = { prompt: string; steps: string[] };

function mix(n: number) {
  const idx = Array.from({ length: n }, (_, i) => i);
  let s = shuffle(idx);
  if (s.every((v, i) => v === i)) s = shuffle(idx);
  return s;
}

export default function OrderGame({ gameId, rounds, preview }: { gameId: string; rounds: Round[]; preview: boolean }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [r, setR] = useState(0);
  const [pool, setPool] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [fb, setFb] = useState<{ ok: boolean; text: string } | null>(null);
  const [res, setRes] = useState<Saved | null>(null);
  const total = useRef(0);
  const t0 = useRef(0);

  function setup(i: number) {
    setR(i);
    setPool(mix(rounds[i].steps.length));
    setChosen([]);
    setTries(0);
    setFb(null);
  }
  function start() {
    total.current = 0;
    t0.current = performance.now();
    setRes(null);
    setPhase("play");
    setup(0);
  }

  function check() {
    const n = rounds[r].steps.length;
    if (chosen.length !== n) return setFb({ ok: false, text: `Em cần xếp đủ ${n} bước.` });
    const inPlace = chosen.filter((v, k) => v === k).length;
    if (inPlace === n) {
      const pts = Math.max(20, 100 - 30 * tries);
      total.current += pts;
      setFb({ ok: true, text: `Chính xác! +${pts} điểm` });
    } else {
      setTries((t) => t + 1);
      setFb({ ok: false, text: `Chưa đúng: có ${inPlace}/${n} bước đã đúng vị trí. Em xếp lại nhé.` });
    }
  }

  async function next() {
    if (r + 1 < rounds.length) return setup(r + 1);
    const ms = Math.round(performance.now() - t0.current);
    setPhase("done");
    setRes(await saveScore(gameId, total.current, ms, { rounds: rounds.length }, preview));
  }

  if (phase === "intro")
    return (
      <div className="panel">
        <p>Mỗi vòng có một nhóm các bước bị xáo trộn. Bấm các bước theo đúng thứ tự, rồi bấm "Kiểm tra". Xếp đúng ngay lần đầu được nhiều điểm nhất.</p>
        <button className="btn-primary mt-4" onClick={start}>Bắt đầu ({rounds.length} vòng)</button>
      </div>
    );
  if (phase === "done" && res) return <ResultCard res={res} preview={preview} onAgain={start} />;

  const round = rounds[r];
  const solved = fb?.ok === true;
  return (
    <div className="panel">
      <p className="text-sm font-semibold text-slate-600">Vòng {r + 1}/{rounds.length}</p>
      <p className="mt-1 text-lg font-bold text-brand-900">{round.prompt}</p>

      <p className="mt-4 text-sm font-semibold">Các bước (bấm để chọn):</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {pool.filter((p) => !chosen.includes(p)).map((p) => (
          <li key={p}>
            <button type="button" disabled={solved} onClick={() => { setChosen((c) => [...c, p]); setFb(null); }} className="rounded-xl border-2 border-brand-200 bg-white px-3 py-2 text-left hover:border-brand-500">
              {round.steps[p]}
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-5 text-sm font-semibold">Thứ tự của em (bấm một bước để bỏ ra):</p>
      <ol className="mt-2 space-y-2">
        {chosen.length === 0 && <li className="text-slate-500">Chưa chọn bước nào.</li>}
        {chosen.map((p, k) => (
          <li key={p}>
            <button type="button" disabled={solved} onClick={() => { setChosen((c) => c.filter((x) => x !== p)); setFb(null); }} className={`flex w-full items-start gap-3 rounded-xl border-2 px-3 py-2 text-left ${solved ? "border-green-600 bg-green-50" : "border-brand-500 bg-brand-50"}`}>
              <span className="font-extrabold">{k + 1}.</span><span>{round.steps[p]}</span>
            </button>
          </li>
        ))}
      </ol>

      <div role="status" aria-live="polite">
        {fb && <p className={`mt-4 rounded-lg p-2.5 text-sm ${fb.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{fb.text}</p>}
      </div>
      <div className="mt-4 flex gap-2">
        {!solved ? <button className="btn-primary" onClick={check}>Kiểm tra</button> : <button className="btn-primary" onClick={next}>{r + 1 < rounds.length ? "Vòng tiếp theo →" : "Xem kết quả"}</button>}
        {!solved && <button className="btn-ghost" onClick={() => { setChosen([]); setFb(null); }}>Xếp lại từ đầu</button>}
      </div>
    </div>
  );
}
