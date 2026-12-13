"use client";

import { useState } from "react";

export default function ResetPasswordButton({ id, name }: { id: string; name: string }) {
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  async function reset() {
    if (!confirm(`Đặt lại mật khẩu cho ${name}?`)) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPw(data.password);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Lỗi");
    } finally {
      setBusy(false);
    }
  }

  if (pw) return <span className="rounded-lg bg-sun-400/30 px-2 py-1 font-mono text-sm">{pw}</span>;
  if (err) return <span className="text-sm text-red-600">{err}</span>;
  return (
    <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={reset} disabled={busy}>
      {busy ? "…" : "Đặt lại mật khẩu"}
    </button>
  );
}
