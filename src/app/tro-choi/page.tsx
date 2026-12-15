import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { GAME_ICONS, GAME_LABELS, platformOf, type GameType } from "@/lib/games";
import Leaderboard from "@/components/Leaderboard";
import NicknameForm from "./NicknameForm";

type Game = { id: string; title: string; type: GameType; grade: number; topic: string; url: string | null };

export default async function GamesPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase.from("game_sets").select("id, title, type, grade, topic, url").eq("published", true).order("grade").order("title").limit(200);
  const games = (data ?? []) as Game[];

  const admin = createAdminClient();
  const { data: mine } = me.role === "student" ? await admin.from("game_scores").select("game_id, score").eq("student_id", me.id) : { data: [] };
  const best = new Map<string, number>();
  (mine ?? []).forEach((r) => best.set(r.game_id, Math.max(best.get(r.game_id) ?? 0, r.score)));

  const m = me.classes?.name?.match(/^\d{1,2}/);
  const myGrade = m ? Number(m[0]) : null;
  const sorted = [...games].sort((a, b) => Number(b.grade === myGrade) - Number(a.grade === myGrade) || a.grade - b.grade);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Ôn tập bằng trò chơi</h1>
        {me.role === "teacher" && <Link href="/quan-tri/tro-choi" className="btn-primary">Quản lý trò chơi</Link>}
      </div>
      <p className="mt-1 mb-6 text-slate-600">Chơi để nhớ bài lâu hơn và leo bảng xếp hạng của lớp.</p>

      {games.length === 0 ? (
        <div className="panel text-slate-600">Thầy/cô chưa tạo trò chơi nào.</div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {sorted.map((g) => (
            <li key={g.id}>
              <Link href={`/tro-choi/${g.id}`} className="panel block h-full transition-colors hover:border-brand-500">
                <p className="text-3xl" aria-hidden>{GAME_ICONS[g.type]}</p>
                <p className="mt-2 text-xs font-semibold text-brand-600">{g.type === "link" && g.url ? platformOf(g.url) : GAME_LABELS[g.type]} · Lớp {g.grade}{g.topic && ` · ${g.topic}`}</p>
                <h2 className="mt-1 text-lg font-bold text-brand-900">{g.title}</h2>
                {best.has(g.id) && <p className="mt-2 text-sm">Điểm cao nhất của em: <b className="text-brand-700">{best.get(g.id)}</b></p>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {me.role === "student" && games.some((g) => g.type !== "link") && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Leaderboard classId={me.class_id} meId={me.id} title={`Bảng xếp hạng lớp ${me.classes?.name ?? ""}`} />
          <NicknameForm initial={me.nickname ?? ""} />
        </div>
      )}
    </div>
  );
}
