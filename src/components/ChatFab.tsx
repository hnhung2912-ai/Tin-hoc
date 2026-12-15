"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ChatPanel from "./ChatPanel";

/** Nút chat nổi ở góc màn hình; ẩn ở trang Hỏi đáp (vì trang đó đã có khung chat lớn) */
export default function ChatFab() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  if (pathname.startsWith("/hoi-dap")) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && (
        <div className="mb-3 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-xl" role="dialog" aria-label="Trợ lý Tin học">
          <div className="flex items-center justify-between bg-brand-700 px-4 py-3 text-white">
            <span className="font-semibold">Trợ lý Tin học</span>
            <div className="flex items-center gap-3 text-sm">
              <Link href="/hoi-dap" className="underline" onClick={() => setOpen(false)}>Mở rộng</Link>
              <button onClick={() => setOpen(false)} aria-label="Đóng khung chat" className="text-lg leading-none">✕</button>
            </div>
          </div>
          <div className="p-3">
            <ChatPanel />
          </div>
        </div>
      )}
      <button onClick={() => setOpen((v) => !v)} className="btn-sun ml-auto !rounded-full !px-4 !py-3 shadow-lg" aria-label="Mở trợ lý AI" aria-expanded={open}>
        🤖 <span className="hidden sm:inline">Hỏi trợ lý</span>
      </button>
    </div>
  );
}
