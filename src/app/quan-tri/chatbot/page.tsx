import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";

type Log = { id: string; question: string; answer: string; mode: string; created_at: string; profiles: { full_name: string; role: string; classes: { name: string } | null } | null };

export default async function ChatLogs() {
  await requireTeacher();
  const supabase = await createClient();
  const { data } = await supabase
    .from("chat_logs")
    .select("id, question, answer, mode, created_at, profiles(full_name, role, classes(name))")
    .order("created_at", { ascending: false })
    .limit(150);
  const logs = (data ?? []) as unknown as Log[];

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Nhật ký chatbot</h1>
        <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
      </div>
      <p className="text-slate-600">150 câu hỏi gần nhất của học sinh. Đọc để biết các em đang vướng ở đâu và bổ sung vào bài kiến thức.</p>
      {logs.length === 0 && <div className="panel text-slate-600">Chưa có câu hỏi nào.</div>}
      {logs.map((l) => (
        <details key={l.id} className="panel">
          <summary className="cursor-pointer">
            <span className="font-semibold">{l.question}</span>
            <span className="block text-sm text-slate-500">
              {l.profiles?.full_name ?? "—"}{l.profiles?.classes?.name && ` · lớp ${l.profiles.classes.name}`} · {fmtDateTime(l.created_at)} · {l.mode === "ai" ? "AI trả lời" : "tra cứu bài"}
            </span>
          </summary>
          <p className="mt-3 whitespace-pre-line rounded-xl bg-brand-50 p-3 text-sm">{l.answer}</p>
        </details>
      ))}
    </div>
  );
}
