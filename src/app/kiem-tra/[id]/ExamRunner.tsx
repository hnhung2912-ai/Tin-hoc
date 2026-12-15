"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReviewList, { type ReviewItem } from "@/components/ReviewList";

type Q = { id: string; question: string; options: { i: number; text: string }[] };
type Result = { score: number; correct: number; total: number; overtime: boolean; review: ReviewItem[] | null; reviewLater: boolean };
const L = ["A", "B", "C", "D"];

export default function ExamRunner({ examId, title, durationMin, count, resume, attemptsLeft }: { examId: string; title: string; durationMin: number; count: number; resume: boolean; attemptsLeft: number }) {
  const router = useRouter();
  const [phase, setPhase] = useState<"intro" | "run" | "done">("intro");
  const [attemptId, setAttemptId] = useState("");
  const [qs, setQs] = useState<Q[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  const endAt = useRef(0);
  const answersRef = useRef(answers);
  const submitting = useRef(false);
  answersRef.current = answers;

  async function start() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/exams/${examId}/start`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Không bắt đầu được.");
      setAttemptId(data.attemptId);
      setQs(data.questions);
      setAnswers(data.answers ?? {});
      endAt.current = performance.now() + data.remainingSec * 1000;
      setLeft(data.remainingSec);
      setPhase("run");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  const submit = useCallback(
    async (auto: boolean) => {
      if (submitting.current) return;
      if (!auto) {
        const un = qs.filter((q) => answersRef.current[q.id] === undefined).length;
        if (!confirm(un ? `Em còn ${un} câu chưa trả lời. Vẫn nộp bài?` : "Nộp bài ngay bây giờ?")) return;
      }
      submitting.current = true;
      setBusy(true);
      setError("");
      try {
        const res = await fetch(`/api/exams/${examId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attemptId, answers: answersRef.current }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Không nộp được bài.");
        setResult(data);
        setPhase("done");
        router.refresh();
      } catch (e) {
        submitting.current = false;
        setError((e instanceof Error ? e.message : "Có lỗi xảy ra.") + " Em bấm nộp lại nhé.");
      } finally {
        setBusy(false);
      }
    },
    [attemptId, examId, qs, router]
  );

  // đồng hồ đếm ngược, tự nộp khi hết giờ
  useEffect(() => {
    if (phase !== "run") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - performance.now()) / 1000));
      setLeft(s);
      if (s <= 0) submit(true);
    }, 500);
    return () => clearInterval(t);
  }, [phase, submit]);

  // tự lưu đáp án
  useEffect(() => {
    if (phase !== "run") return;
    const t = setTimeout(() => {
      fetch(`/api/exams/${examId}/save`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId, answers }) }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [answers, phase, attemptId, examId]);

  // cảnh báo khi định thoát giữa chừng
  useEffect(() => {
    if (phase !== "run") return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [phase]);

  if (phase === "intro")
    return (
      <div>
        <h1 className="mt-3 text-2xl font-extrabold text-brand-900 sm:text-3xl">{title}</h1>
        <div className="panel mt-4 space-y-3">
          <ul className="list-disc space-y-1 pl-5">
            <li><b>{count} câu</b> trắc nghiệm, làm trong <b>{durationMin} phút</b>.</li>
            <li>Đồng hồ chạy ngay khi em bấm "{resume ? "Tiếp tục" : "Bắt đầu"}" và không dừng lại, kể cả khi em thoát ra.</li>
            <li>Hết giờ hệ thống tự nộp bài. Đáp án em chọn được tự lưu sau mỗi lần chọn.</li>
            <li>Em còn <b>{attemptsLeft}</b> lần làm bài{resume ? " (bao gồm lượt đang làm dở)" : ""}. Trong lúc làm bài, trợ lý AI sẽ không trả lời.</li>
          </ul>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button className="btn-primary" onClick={start} disabled={busy}>{busy ? "Đang tải đề…" : resume ? "Tiếp tục làm bài" : "Bắt đầu làm bài"}</button>
        </div>
      </div>
    );

  if (phase === "done" && result)
    return (
      <div>
        <h1 className="mt-3 text-2xl font-extrabold text-brand-900 sm:text-3xl">{title}</h1>
        <div className="panel mt-4 text-center">
          <p className="text-sm font-semibold text-slate-600">Em đã nộp bài</p>
          <p className="mt-1 text-5xl font-extrabold text-brand-700">{String(result.score).replace(".", ",")}</p>
          <p className="mt-1 text-slate-700">{result.correct}/{result.total} câu đúng</p>
          {result.overtime && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">Bài nộp quá giờ nên chỉ tính các đáp án đã được lưu trước khi hết giờ.</p>}
          {result.reviewLater && <p className="mt-2 rounded-lg bg-brand-50 p-2 text-sm">Đáp án sẽ hiện sau khi thầy/cô đóng bài kiểm tra.</p>}
          <Link href="/kiem-tra" className="btn-primary mt-4">Về danh sách bài kiểm tra</Link>
        </div>
        {result.review && (
          <div className="mt-6">
            <h2 className="mb-3 text-xl font-extrabold text-brand-900">Xem lại bài làm</h2>
            <ReviewList items={result.review} />
          </div>
        )}
      </div>
    );

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const answered = qs.filter((q) => answers[q.id] !== undefined).length;

  return (
    <div>
      <div className="sticky top-[4.25rem] z-30 mt-3 flex items-center justify-between rounded-2xl border border-brand-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <div>
          <p className="font-bold text-brand-900">{title}</p>
          <p className="text-sm text-slate-600">Đã trả lời {answered}/{qs.length}</p>
        </div>
        <div role="timer" className={`rounded-xl px-3 py-1.5 text-2xl font-extrabold tabular-nums ${left <= 60 ? "bg-red-100 text-red-700" : "bg-brand-50 text-brand-700"}`}>
          {mm}:{ss}
        </div>
      </div>

      <ol className="mt-5 space-y-5">
        {qs.map((q, n) => (
          <li key={q.id}>
            <fieldset className="panel">
              <legend className="sr-only">Câu {n + 1}</legend>
              <p className="font-bold">Câu {n + 1}. {q.question}</p>
              <div className="mt-3 space-y-2">
                {q.options.map((o, k) => {
                  const on = answers[q.id] === o.i;
                  return (
                    <label key={o.i} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3 py-2.5 ${on ? "border-brand-500 bg-brand-50" : "border-brand-100 hover:border-brand-200"}`}>
                      <input type="radio" name={`q-${q.id}`} className="mt-1 h-4 w-4" checked={on} onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.i }))} />
                      <span><b>{L[k]}.</b> {o.text}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 text-center">
        <button className="btn-primary !px-8 !py-3" onClick={() => submit(false)} disabled={busy}>{busy ? "Đang nộp…" : "Nộp bài"}</button>
      </div>
    </div>
  );
}
