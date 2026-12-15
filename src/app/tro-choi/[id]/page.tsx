import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { GAME_LABELS, type CrosswordData, type GameType, type MatchData, type OrderData } from "@/lib/games";
import Leaderboard from "@/components/Leaderboard";
import QuizGame from "./QuizGame";
import MatchGame from "./MatchGame";
import OrderGame from "./OrderGame";
import CrosswordGame from "./CrosswordGame";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  const supabase = await createClient();
  const { data: g } = await supabase.from("game_sets").select("id, title, type, grade, topic, data").eq("id", id).maybeSingle();
  if (!g) notFound();
  const type = g.type as GameType;
  const preview = me.role !== "student";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/tro-choi" className="text-sm font-medium text-brand-600">← Danh sách trò chơi</Link>
      <p className="mt-3 text-sm font-semibold text-brand-600">{GAME_LABELS[type]} · Lớp {g.grade}{g.topic && ` · ${g.topic}`}</p>
      <h1 className="mt-1 mb-5 text-2xl font-extrabold text-brand-900 sm:text-3xl">{g.title}</h1>

      {type === "quiz" && <QuizGame gameId={g.id} preview={preview} />}
      {type === "match" && <MatchGame gameId={g.id} pairs={(g.data as MatchData).pairs} preview={preview} />}
      {type === "order" && <OrderGame gameId={g.id} rounds={(g.data as OrderData).rounds} preview={preview} />}
      {type === "crossword" && <CrosswordGame gameId={g.id} keyWord={(g.data as CrosswordData).key} rows={(g.data as CrosswordData).rows} preview={preview} />}

      {me.role === "student" && (
        <div className="mt-8">
          <Leaderboard classId={me.class_id} meId={me.id} gameId={g.id} title="Bảng xếp hạng trò này (lớp em)" />
        </div>
      )}
    </div>
  );
}
