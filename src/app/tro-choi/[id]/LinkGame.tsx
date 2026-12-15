"use client";

import { useState } from "react";

export default function LinkGame({ url, platform, note }: { url: string; platform: string; note: string }) {
  const [embed, setEmbed] = useState(false);

  return (
    <div className="space-y-4">
      <div className="panel">
        <p className="text-sm font-semibold text-slate-600">Trò chơi trên {platform}</p>
        {note && <p className="mt-2 whitespace-pre-line rounded-xl bg-brand-50 p-3">{note}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={url} target="_blank" rel="noopener noreferrer" className="btn-primary">Mở trò chơi ↗</a>
          <button type="button" className="btn-ghost" onClick={() => setEmbed((v) => !v)} aria-expanded={embed}>
            {embed ? "Ẩn khung chơi" : "Chơi ngay trong trang này"}
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600">Trò chơi mở ở trang web khác, điểm số không được lưu vào bảng xếp hạng của lớp.</p>
      </div>

      {embed && (
        <div>
          <iframe
            src={url}
            title={`Trò chơi trên ${platform}`}
            className="h-[75vh] w-full rounded-2xl border border-brand-200 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation"
            allow="fullscreen"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          <p className="mt-2 text-sm text-slate-600">Nếu khung bị trống hoặc báo lỗi, trang đó không cho nhúng. Em bấm "Mở trò chơi" để chơi ở tab mới nhé.</p>
        </div>
      )}
    </div>
  );
}
