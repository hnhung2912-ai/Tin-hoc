import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  role: "student" | "teacher";
  full_name: string;
  student_code: string | null;
  class_id: string | null;
  nickname: string | null;
  classes: { name: string } | null;
};

/** Trả về null nếu chưa đăng nhập hoặc chưa có hồ sơ. */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, role, full_name, student_code, class_id, nickname, classes(name)")
    .eq("id", user.id)
    .maybeSingle();
  return (data as unknown as Profile) ?? null;
}

export async function requireProfile() {
  const p = await getProfile();
  if (!p) redirect("/login");
  return p;
}

export async function requireTeacher() {
  const p = await requireProfile();
  if (p.role !== "teacher") redirect("/");
  return p;
}
