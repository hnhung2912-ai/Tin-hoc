"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { toLoginEmail } from "@/lib/student";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const account = String(formData.get("account") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");

  if (!account || !password) return { error: "Em hãy nhập đủ mã học sinh (hoặc email) và mật khẩu." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: toLoginEmail(account),
    password,
  });
  if (error) return { error: "Sai mã học sinh hoặc mật khẩu. Em kiểm tra lại, hoặc nhờ thầy/cô đặt lại mật khẩu." };

  // Chỉ cho chuyển hướng trong nội bộ site
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
