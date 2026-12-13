"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteLesson({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm(`Xóa bài "${title}"? Thẻ ghi nhớ, file đính kèm và dấu "cần ôn lại" của học sinh sẽ mất, không khôi phục được.`)) return;
    setBusy(true);
    const supabase = createClient();
    const { data: files } = await supabase.from("lesson_files").select("file_path").eq("lesson_id", id);
    const paths = (files ?? []).map((f) => f.file_path as string);
    if (paths.length) await supabase.storage.from("knowledge").remove(paths);
    const { error } = await supabase.from("lessons").delete().eq("id", id);
    setBusy(false);
    if (error) return alert("Không xóa được: " + error.message);
    router.refresh();
  }

  return (
    <button onClick={remove} disabled={busy} className="btn-ghost !border-red-200 !px-3 !py-1.5 text-xs !text-red-700 hover:!bg-red-50">
      {busy ? "…" : "Xóa"}
    </button>
  );
}
