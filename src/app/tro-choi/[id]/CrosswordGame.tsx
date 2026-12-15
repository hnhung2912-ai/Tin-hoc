"use client";

import { useRef, useState } from "react";
import { stripDiacritics } from "@/lib/text";
import { ResultCard, saveScore, type Saved } from "./shared";

type Row = { clue: string; answer: string; keyIndex: number };
const cmp = (s: string) => stripDiacritics(s).toUpperCase().replace(/[^A-Z0-9]/g, "");

export default function CrosswordGame({ gameId, keyWord, rows, preview }: { gameId: string; keyWord: string; rows: Row[]; preview: boolean }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [solved, setSolved] = useState<boolean[]>([]);
  const [hints, setHints] = useState<number[]>([]);
  const [inputs, setInputs] = useState<string[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [keyDone, setKeyDone] = useState(false);
  const [keyWrong, setKeyWrong] = useState(false);
  const [res, setRes] = useState<Saved | null>(null);
  const t0 = useRef(0);

  const maxKey = Math.max(...rows.map((r) => r.keyIndex));
  const maxRight = Math.max(...rows.map((r) => r.answer.length - r.keyIndex - 1));
  const cols = maxKey + 1 + maxRight;
  const keyLetters = Array.from(keyWord);

  function start() {
    setSolved(rows.map(() => false));
    setHints(rows.map(() => 0));
    setInputs(rows.map(() => ""));
    setKeyInput("");
    setKeyDone(false);
    setKeyWrong(false);
    setWrong(null);
    setRes(null);
    t0.current = performance.now();
    setPhase("play");
  }

  function checkRow(i: number) {
    if (cmp(inputs[i]) === cmp(rows[i].answer)) {
      setSolved((s) => s.map((v, k) => (k === i ? true : v)));
      setWrong(null);
    } else setWrong(i);
  }

  function checkKey() {
    if (cmp(keyInput) === cmp(keyWord)) {
      setKeyDone(true);
      setKeyWrong(false);
    } else setKeyWrong(true);
  }

  async function finish() {
    const ms = Math.round(performance.now() - t0.current);
    const rowPts = rows.reduce((t, _r, i) => t + (solved[i] ? Math.max(20, 100 - 20 * hints[i]) : 0), 0);
    const score = rowPts + (keyDone ? 200 : 0);
    setPhase("done");
    setRes(await saveScore(gameId, score, ms, { solved: solved.filter(Boolean).length, key: keyDone }, preview));
  }

  if (phase === "intro")
    return (
      <div className="panel">
        <p>Trả lời các hàng ngang, mỗi hàng có một chữ cái nằm ở cột từ khóa. Giải được càng nhiều hàng càng dễ đoán ra <b>từ khóa</b> (đoán đúng được +200 điểm). Em có thể gõ có dấu hoặc không dấu.</p>
        <button className="btn-primary mt-4" onClick={start}>Bắt đầu</button>
      </div>
    );
  if (phase === "done" && res) return <ResultCard res={res} preview={preview} extra={`Từ khóa: ${keyWord}`} onAgain={start} />;

  const allSolved = solved.every(Boolean);

  return (
    <div className="space-y-4">
      <div className="panel">
        <p className="text-sm font-semibold text-slate-600">Từ khóa ({keyLetters.length} chữ cái)</p>
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Từ khóa đang hiện">
          {keyLetters.map((c, i) => (
            <span key={i} className="grid h-10 w-10 place-items-center rounded-lg bg-sun-400 text-xl font-extrabold text-brand-900">
              {keyDone || solved[i] ? c : "?"}
            </span>
          ))}
        </div>
        {!keyDone && (
          <div className="mt-3 flex flex-wrap gap-2">
            <label htmlFor="key" className="sr-only">Đoán từ khóa</label>
            <input id="key" className="input !w-64" value={keyInput} onChange={(e) => { setKeyInput(e.target.value); setKeyWrong(false); }} onKeyDown={(e) => e.key === "Enter" && checkKey()} placeholder="Em đoán từ khóa là gì?" autoComplete="off" />
            <button className="btn-primary" onClick={checkKey}>Đoán từ khóa</button>
          </div>
        )}
        <div role="status" aria-live="polite">
          {keyWrong && <p className="mt-2 text-sm text-red-700">Chưa đúng, em thử lại nhé.</p>}
          {keyDone && <p className="mt-2 text-sm font-bold text-green-700">Chính xác! +200 điểm</p>}
          {allSolved && !keyDone && <p className="mt-2 text-sm text-slate-700">Em đã giải hết các hàng. Hãy ghép các chữ cái ở cột từ khóa để đoán từ khóa nhé.</p>}
        </div>
      </div>

      <ol className="space-y-3">
        {rows.map((r, i) => {
          const offset = maxKey - r.keyIndex;
          return (
            <li key={i} className="panel !p-4">
              <p className="font-semibold"><span className="mr-1 text-brand-600">{i + 1}.</span>{r.clue} <span className="text-sm text-slate-500">({r.answer.length} chữ cái)</span></p>
              <div className="mt-2 overflow-x-auto">
                <div className="flex" style={{ width: cols * 34 }} aria-hidden>
                  {Array.from({ length: cols }, (_, c) => {
                    const pos = c - offset;
                    if (pos < 0 || pos >= r.answer.length) return <span key={c} className="h-8 w-8" style={{ marginRight: 2 }} />;
                    const show = solved[i] || pos < hints[i];
                    const isKey = pos === r.keyIndex;
                    return (
                      <span key={c} style={{ marginRight: 2 }} className={`grid h-8 w-8 place-items-center rounded border font-bold ${isKey ? "border-sun-500 bg-sun-400" : "border-brand-200 bg-white"} ${solved[i] ? "text-green-800" : ""}`}>
                        {show ? r.answer[pos] : ""}
                      </span>
                    );
                  })}
                </div>
              </div>
              {solved[i] ? (
                <p className="mt-2 text-sm font-bold text-green-700">✓ Đúng: {r.answer}</p>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label htmlFor={`a${i}`} className="sr-only">Đáp án hàng {i + 1}</label>
                  <input id={`a${i}`} className="input !w-56 !py-2" value={inputs[i]} autoComplete="off" onChange={(e) => { setInputs((l) => l.map((x, k) => (k === i ? e.target.value : x))); setWrong(null); }} onKeyDown={(e) => e.key === "Enter" && checkRow(i)} />
                  <button className="btn-primary !py-2" onClick={() => checkRow(i)}>Kiểm tra</button>
                  <button className="btn-ghost !py-2" disabled={hints[i] >= r.answer.length - 1} onClick={() => setHints((h) => h.map((x, k) => (k === i ? x + 1 : x)))}>Gợi ý chữ cái (−20)</button>
                  {wrong === i && <span role="status" className="text-sm text-red-700">Chưa đúng, thử lại nhé.</span>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="text-center">
        <button className="btn-sun" onClick={finish}>{keyDone || allSolved ? "Hoàn thành và tính điểm" : "Kết thúc sớm và tính điểm"}</button>
      </div>
    </div>
  );
}
