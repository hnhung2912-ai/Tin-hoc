"use client";

import { useState } from "react";

/** Khung chat nổi. Bước 5 sẽ nối với API chatbot ở máy chủ. */
export default function ChatFab() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div className="mb-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xl">
          <div className="flex items-center justify-between bg-brand-700 px-4 py-3 text-white">
            <span className="font-semibold">Trợ lý Tin học</span>
            <button onClick={() => setOpen(false)} aria-label="Đóng khung chat" className="text-lg leading-none">✕</button>
          </div>
          <div className="space-y-3 p-4 text-sm">
            <p className="rounded-xl bg-brand-50 p-3">Chào em! Trợ lý AI sẽ hoạt động sau khi hoàn thành bước 5.</p>
            <div className="flex gap-2">
              <input className="input !py-2 text-sm" placeholder="Em muốn hỏi gì?" disabled />
              <button className="btn-primary !px-3" disabled>Gửi</button>
            </div>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className="btn-sun ml-auto !rounded-full !px-4 !py-3 shadow-lg"
        aria-label="Mở trợ lý AI"
      >
        🤖 <span className="hidden sm:inline">Hỏi trợ lý</span>
      </button>
    </div>
  );
}
