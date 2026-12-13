"use client";

import { useState } from "react";

type Card = { front: string; back: string };

export default function FlashcardDeck({ cards }: { cards: Card[] }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) return null;
  const card = cards[order[pos]];

  const go = (d: number) => {
    setFlipped(false);
    setPos((p) => (p + d + cards.length) % cards.length);
  };
  const shuffle = () => {
    const a = cards.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    setOrder(a);
    setPos(0);
    setFlipped(false);
  };

  return (
    <section aria-label="Thẻ ghi nhớ" className="mt-10">
      <h2 className="text-xl font-extrabold text-brand-900">Thẻ ghi nhớ</h2>
      <p className="mt-1 text-sm text-slate-600">Đọc mặt trước, tự nhớ câu trả lời rồi bấm vào thẻ để lật. Dùng phím ← → để chuyển thẻ, phím cách để lật.</p>

      <div
        className="mt-4"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          aria-label={flipped ? "Mặt sau, bấm để lật lại" : "Mặt trước, bấm để lật"}
          className={`flex min-h-52 w-full flex-col items-center justify-center rounded-2xl border-2 p-6 text-center shadow-sm transition-colors ${
            flipped ? "border-sun-500 bg-sun-400/20" : "border-brand-200 bg-white"
          }`}
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{flipped ? "Trả lời" : "Câu hỏi"}</span>
          <span className="mt-3 whitespace-pre-line text-xl font-bold text-brand-900 sm:text-2xl" aria-live="polite">
            {flipped ? card.back : card.front}
          </span>
        </button>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => go(-1)}>← Trước</button>
            <button type="button" className="btn-primary" onClick={() => go(1)}>Sau →</button>
          </div>
          <p className="text-sm font-medium text-slate-600">Thẻ {pos + 1}/{cards.length}</p>
          <button type="button" className="btn-ghost" onClick={shuffle}>🔀 Xáo trộn</button>
        </div>
      </div>
    </section>
  );
}
