import { createClient } from "@/lib/supabase/server";

export type ApiProfile = { id: string; role: "student" | "teacher"; class_id: string | null; full_name: string };

export async function getApiProfile(): Promise<ApiProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, role, class_id, full_name").eq("id", user.id).maybeSingle();
  return (data as ApiProfile) ?? null;
}
