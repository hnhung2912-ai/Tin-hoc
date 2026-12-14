"use client";

import { useState } from "react";

export type QuizQuestion = { question: string; options: string[]; correct_index: number; explanation: string };
type RunItem = { id: number; q: QuizQuestion; opts: { text: string; ok: boolean }[] };

const LETTERS = ["A", "B", "C", "D"];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildRun(all: QuizQuestion[], ids: number[]): RunItem[] {
  return shuffle(ids).map((id) => {
    const q = all[id];
    return { id, q, opts: shuffle(q.options.map((text, n) => ({ text, ok: n === q.correct_index }))) };
  });
}

export default function QuickQuiz({ questions }: { questions: QuizQuestion[] }) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [run, setRun] = useState<RunItem[]>([]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]);

  if (questions.length === 0) return null;

  function start(ids: number[]) {
    setRun(buildRun(questions, ids));
    setI(0);
    setPicked(null);
    setScore(0);
    setWrong([]);
    setPhase("play");
  }
  const allIds = questions.map((_, n) => n);

  function pick(n: number) {
    if (picked !== null) return;
    setPicked(n);
    if (run[i].opts[n].ok) setScore((s) => s + 1);
    else setWrong((w) => [...w, run[i].id]);
  }
  function next() {
    if (i + 1 < run.length) {
      setI(i + 1);
      setPicked(null);
    } else setPhase("done");
  }

  return (
    <section aria-label="Câu hỏi nhanh" className="mt-10">
      <h2 className="text-xl font-extrabold text-brand-900">Câu hỏi nhanh</h2>

      {phase === "intro" && (
        <div className="panel mt-3">
          <p>
            Có <b>{questions.length} câu</b> trắc nghiệm ngắn để em tự kiểm tra xem đã nắm bài chưa. Làm xong biết đúng sai ngay, kết quả không tính điểm.
          </p>
          <button type="button" className="btn-primary mt-4" onClick={() => start(allIds)}>Bắt đầu</button>
        </div>
      )}

      {phase === "play" && run[i] && (
        <div className="panel mt-3">
          <div className="flex items-center justify-between text-sm font-medium text-slate-600">
            <span>Câu {i + 1}/{run.length}</span>
            <span>Đúng: {score}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50" aria-hidden>
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${((i + (picked !== null ? 1 : 0)) / run.length) * 100}%` }} />
          </div>

          <p className="mt-5 whitespace-pre-line text-lg font-bold text-brand-900">{run[i].q.question}</p>

          <ul className="mt-4 space-y-2.5">
            {run[i].opts.map((o, n) => {
              const chosen = picked === n;
              const reveal = picked !== null;
              const state = !reveal ? "idle" : o.ok ? "right" : chosen ? "wrong" : "dim";
              const cls =
                state === "right"
                  ? "border-green-600 bg-green-50 text-green-900"
                  : state === "wrong"
                    ? "border-red-500 bg-red-50 text-red-900"
                    : state === "dim"
                      ? "border-brand-100 bg-white text-slate-400"
                      : "border-brand-200 bg-white hover:border-brand-500 hover:bg-brand-50";
              return (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => pick(n)}
                    disabled={reveal}
                    className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${cls}`}
                  >
                    <span className="font-extrabold">{LETTERS[n]}.</span>
                    <span className="flex-1">{o.text}</span>
                    {state === "right" && <span className="font-bold">✓ Đúng</span>}
                    {state === "wrong" && <span className="font-bold">✗ Em chọn</span>}
                  </button>
                </li>
              );
            })}
          </ul>

          <div role="status" aria-live="polite">
            {picked !== null && (
              <div className="mt-4 rounded-xl bg-brand-50 p-3">
                <p className="font-bold">
                  {run[i].opts[picked].ok ? "Chính xác! 🎉" : `Chưa đúng. Đáp án đúng là ${LETTERS[run[i].opts.findIndex((o) => o.ok)]}.`}
                </p>
                {run[i].q.explanation && <p className="mt-1 text-slate-700">{run[i].q.explanation}</p>}
              </div>
            )}
          </div>

          {picked !== null && (
            <button type="button" className="btn-primary mt-4" onClick={next} autoFocus>
              {i + 1 < run.length ? "Câu tiếp theo →" : "Xem kết quả"}
            </button>
          )}
        </div>
      )}

      {phase === "done" && (
        <div className="panel mt-3 text-center">
          <p className="text-sm font-semibold text-slate-600">Kết quả</p>
          <p className="mt-1 text-4xl font-extrabold text-brand-700">{score}/{run.length}</p>
          <p className="mt-2 text-slate-700">
            {score === run.length
              ? "Tuyệt vời! Em đã nắm vững phần này."
              : score >= run.length / 2
                ? "Khá tốt! Em xem lại những câu sai rồi thử lại nhé."
                : "Em đọc lại nội dung bài ở trên rồi làm lại, lần sau sẽ tốt hơn."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-primary" onClick={() => start(allIds)}>Làm lại tất cả</button>
            {wrong.length > 0 && (
              <button type="button" className="btn-ghost" onClick={() => start(wrong)}>Chỉ làm lại {wrong.length} câu sai</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
