"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NicknameForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMsg("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = user ? await supabase.from("profiles").update({ nickname: v.trim().slice(0, 30) || null }).eq("id", user.id) : { error: { message: "Chưa đăng nhập" } };
    setBusy(false);
    if (error) return setMsg("Không lưu được: " + error.message);
    setMsg("Đã lưu.");
    router.refresh();
  }

  return (
    <div className="panel">
      <label htmlFor="nick" className="label">Tên hiện trên bảng xếp hạng</label>
      <div className="flex gap-2">
        <input id="nick" className="input" maxLength={30} value={v} onChange={(e) => setV(e.target.value)} placeholder="Để trống thì dùng họ tên của em" />
        <button className="btn-primary" onClick={save} disabled={busy}>Lưu</button>
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
