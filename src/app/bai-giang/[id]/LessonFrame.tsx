"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type State = Record<string, string>;

export default function LessonFrame({ lessonId, src, readOnly, title }: { lessonId: string; src: string; readOnly: boolean; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const pending = useRef<State | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState("");

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const data = pending.current;
    if (!data) return;
    pending.current = null;
    setStatus("Đang lưu tiến độ…");
    try {
      const res = await fetch(`/api/html-lessons/${lessonId}/state`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }), keepalive: true });
      setStatus(res.ok ? "Đã lưu tiến độ ✓" : "Chưa lưu được tiến độ");
    } catch {
      setStatus("Chưa lưu được tiến độ (mất mạng?)");
    }
  }, [lessonId]);

  useEffect(() => {
    if (readOnly) return;
    function onMessage(e: MessageEvent) {
      // chỉ nhận thông điệp từ chính khung bài giảng này
      if (e.source !== frame.current?.contentWindow) return;
      const m = e.data as { source?: string; type?: string; data?: unknown } | null;
      if (!m || m.source !== "tinhocso" || m.type !== "state" || !m.data || typeof m.data !== "object") return;
      pending.current = m.data as State;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1500);
    }
    const onHide = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [readOnly, flush]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost" onClick={() => wrap.current?.requestFullscreen?.()}>⛶ Toàn màn hình</button>
        <a href={src} target="_blank" rel="noopener noreferrer" className="btn-ghost">Mở ở tab mới ↗</a>
        <span role="status" aria-live="polite" className="text-sm text-slate-600">{readOnly ? "Chế độ xem (không lưu tiến độ)" : status}</span>
      </div>
      <div ref={wrap} className="overflow-hidden rounded-2xl border border-brand-200 bg-white">
        <iframe
          ref={frame}
          src={src}
          title={title}
          className="h-[85vh] min-h-[560px] w-full bg-white"
          sandbox="allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads allow-presentation"
          allow="fullscreen"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}
