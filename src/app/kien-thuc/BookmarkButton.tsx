"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function BookmarkButton({
  lessonId,
  initial,
  onChange,
  compact,
}: {
  lessonId: string;
  initial: boolean;
  onChange?: (marked: boolean) => void;
  compact?: boolean;
}) {
  const [marked, setMarked] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    const next = !marked;
    setMarked(next);
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    let failed = !user;
    if (user) {
      const { error } = next
        ? await supabase.from("lesson_bookmarks").insert({ student_id: user.id, lesson_id: lessonId })
        : await supabase.from("lesson_bookmarks").delete().eq("student_id", user.id).eq("lesson_id", lessonId);
      failed = !!error;
    }
    setBusy(false);
    if (failed) setMarked(!next);
    else onChange?.(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={marked}
      className={`${compact ? "px-2.5 py-1.5 text-xs" : "px-4 py-2 text-sm"} inline-flex items-center gap-1.5 rounded-xl border font-semibold transition-colors ${
        marked ? "border-sun-500 bg-sun-400/30 text-brand-900" : "border-brand-200 bg-white text-brand-700 hover:bg-brand-50"
      }`}
    >
      <span aria-hidden>{marked ? "★" : "☆"}</span>
      {marked ? "Cần ôn lại" : compact ? "Đánh dấu" : "Đánh dấu cần ôn lại"}
    </button>
  );
}
