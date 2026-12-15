import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { GAME_ICONS, GAME_LABELS, platformOf, type GameType } from "@/lib/games";
import DeleteGame from "./DeleteGame";

type G = { id: string; title: string; type: GameType; grade: number; topic: string; published: boolean; url: string | null };

export default async function GamesAdmin() {
  await requireTeacher();
  const supabase = await createClient();
  const { data } = await supabase.from("game_sets").select("id, title, type, grade, topic, published, url").order("grade").order("title").limit(300);
  const games = (data ?? []) as G[];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Quản lý trò chơi</h1>
        <div className="flex gap-2">
          <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
          <Link href="/quan-tri/tro-choi/moi" className="btn-primary">+ Thêm trò chơi bằng link</Link>
        </div>
      </div>
      {games.length === 0 && <div className="panel text-slate-600">Chưa có trò chơi nào. Bấm "Thêm trò chơi bằng link" để bắt đầu.</div>}
      {games.map((g) => (
        <div key={g.id} className="panel flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href={`/tro-choi/${g.id}`} className="text-lg font-bold text-brand-700 hover:underline">{GAME_ICONS[g.type]} {g.title}</Link>
            <p className="text-sm text-slate-600">{g.type === "link" && g.url ? platformOf(g.url) : GAME_LABELS[g.type]} · Lớp {g.grade}{g.topic && ` · ${g.topic}`}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${g.published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{g.published ? "Đang mở" : "Nháp"}</span>
            <Link href={`/quan-tri/tro-choi/${g.id}/sua`} className="btn-primary !px-3 !py-1.5 text-xs">Sửa</Link>
            <DeleteGame id={g.id} title={g.title} />
          </div>
        </div>
      ))}
    </div>
  );
}
