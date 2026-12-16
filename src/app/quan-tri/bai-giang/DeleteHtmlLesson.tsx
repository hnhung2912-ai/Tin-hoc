"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteHtmlLesson({ id, title, redirectTo }: { id: string; title: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!confirm(`Xóa bài giảng "${title}"? Tiến độ làm bài của học sinh trong bài này cũng mất, không khôi phục được.`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/html-lessons/${id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return alert((await res.json().catch(() => ({}))).error || "Không xóa được.");
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }
  return (
    <button onClick={remove} disabled={busy} className="btn-ghost !border-red-200 !px-3 !py-1.5 text-xs !text-red-700 hover:!bg-red-50">{busy ? "…" : "Xóa"}</button>
  );
}
