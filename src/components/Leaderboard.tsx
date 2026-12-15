import { createAdminClient } from "@/lib/supabase/admin";

type Score = { game_id: string; student_id: string; score: number };

/** Bảng xếp hạng trong phạm vi một lớp. Có gameId: điểm cao nhất của từng bạn ở trò đó; không có: tổng điểm cao nhất của các trò. */
export default async function Leaderboard({ classId, meId, gameId, title }: { classId: string | null; meId: string; gameId?: string; title: string }) {
  if (!classId) return null;
  const admin = createAdminClient();
  const { data: studs } = await admin.from("profiles").select("id, full_name, nickname").eq("role", "student").eq("class_id", classId).limit(1000);
  const ids = (studs ?? []).map((s) => s.id as string);
  if (!ids.length) return null;

  let q = admin.from("game_scores").select("game_id, student_id, score").in("student_id", ids).limit(20000);
  if (gameId) q = q.eq("game_id", gameId);
  const { data } = await q;

  // điểm cao nhất của mỗi bạn ở mỗi trò
  const best = new Map<string, number>();
  ((data ?? []) as Score[]).forEach((r) => {
    const k = `${r.student_id}|${r.game_id}`;
    best.set(k, Math.max(best.get(k) ?? 0, r.score));
  });
  const totals = new Map<string, number>();
  best.forEach((v, k) => {
    const sid = k.split("|")[0];
    totals.set(sid, (totals.get(sid) ?? 0) + v);
  });

  const nameOf = new Map((studs ?? []).map((s) => [s.id as string, (s.nickname as string | null) || (s.full_name as string)]));
  const rows = Array.from(totals.entries())
    .map(([id, score]) => ({ id, score, name: nameOf.get(id) ?? "—" }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  return (
    <section className="panel" aria-label={title}>
      <h2 className="text-lg font-extrabold text-brand-900">🏆 {title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-slate-600">Chưa có ai ghi điểm. Em hãy là người đầu tiên!</p>
      ) : (
        <ol className="mt-3 space-y-1.5">
          {rows.map((r, i) => (
            <li key={r.id} className={`flex items-center justify-between rounded-xl px-3 py-2 ${r.id === meId ? "bg-sun-400/30 font-bold" : "bg-brand-50"}`}>
              <span>
                <span className="mr-2 inline-block w-6 text-center font-extrabold">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
                {r.name}
                {r.id === meId && " (em)"}
              </span>
              <span className="font-extrabold text-brand-700">{r.score}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
