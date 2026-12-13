import { createClient } from "@/lib/supabase/server";

/** Dùng trong API route: trả về true nếu người gọi là giáo viên đã đăng nhập. */
export async function isTeacherRequest(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "teacher";
}
