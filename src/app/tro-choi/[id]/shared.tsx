"use client";

import Link from "next/link";

export type Saved = { score: number; best: number | null; saved: boolean };

/** Gửi điểm lên máy chủ (bỏ qua nếu là giáo viên xem thử) */
export async function saveScore(gameId: string, score: number, durationMs: number, detail: unknown, preview: boolean): Promise<Saved> {
  if (preview) return { score, best: null, saved: false };
  try {
    const res = await fetch(`/api/games/${gameId}/score`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ score, durationMs, detail }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { score, best: null, saved: false };
    return { score: data.score, best: data.best, saved: true };
  } catch {
    return { score, best: null, saved: false };
  }
}

export function ResultCard({ res, preview, extra, onAgain }: { res: Saved; preview: boolean; extra?: string; onAgain: () => void }) {
  return (
    <div className="panel text-center">
      <p className="text-sm font-semibold text-slate-600">Hoàn thành!</p>
      <p className="mt-1 text-5xl font-extrabold text-brand-700">{res.score}</p>
      <p className="text-slate-700">điểm</p>
      {extra && <p className="mt-2 text-slate-700">{extra}</p>}
      {res.best !== null && <p className="mt-2 text-sm">Điểm cao nhất của em ở trò này: <b>{res.best}</b></p>}
      {preview && <p className="mt-2 rounded-lg bg-brand-50 p-2 text-sm">Đây là bản xem thử, điểm không được lưu.</p>}
      {!preview && !res.saved && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-800">Chưa lưu được điểm lên bảng xếp hạng. Em kiểm tra mạng rồi chơi lại nhé.</p>}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button className="btn-primary" onClick={onAgain}>Chơi lại</button>
        <Link href="/tro-choi" className="btn-ghost">Về danh sách trò chơi</Link>
      </div>
    </div>
  );
}
