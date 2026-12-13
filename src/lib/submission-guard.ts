import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApiProfile } from "@/lib/api-auth";

export type AssignmentRow = {
  id: string;
  class_id: string;
  due_at: string;
  allow_late: boolean;
  allowed_types: string[];
};

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Kiểm tra học sinh được phép nộp bài này lúc này. Trả về bài tập + cờ nộp trễ, hoặc một phản hồi lỗi. */
export async function loadOpenAssignment(admin: SupabaseClient, me: ApiProfile, assignmentId: unknown) {
  if (typeof assignmentId !== "string") return { error: fail("Thiếu mã bài tập.") };
  const { data } = await admin
    .from("assignments")
    .select("id, class_id, due_at, allow_late, allowed_types")
    .eq("id", assignmentId)
    .maybeSingle();
  const a = data as AssignmentRow | null;
  if (!a || a.class_id !== me.class_id) return { error: fail("Không tìm thấy bài tập.", 404) };
  const late = Date.now() > new Date(a.due_at).getTime();
  if (late && !a.allow_late) return { error: fail("Đã hết hạn nộp bài này.") };
  return { a, late };
}

export { fail };
