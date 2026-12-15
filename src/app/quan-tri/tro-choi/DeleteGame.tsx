"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteGame({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!confirm(`Xóa trò chơi "${title}"? Điểm của học sinh ở trò này cũng bị xóa.`)) return;
    setBusy(true);
    const { error } = await createClient().from("game_sets").delete().eq("id", id);
    setBusy(false);
    if (error) return alert("Không xóa được: " + error.message);
    router.refresh();
  }
  return (
    <button onClick={remove} disabled={busy} className="btn-ghost !border-red-200 !px-3 !py-1.5 text-xs !text-red-700 hover:!bg-red-50">{busy ? "…" : "Xóa"}</button>
  );
}
