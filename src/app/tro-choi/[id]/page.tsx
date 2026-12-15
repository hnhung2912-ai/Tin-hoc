import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { GAME_LABELS, platformOf, safeUrl, type CrosswordData, type GameType, type MatchData, type OrderData } from "@/lib/games";
import Leaderboard from "@/components/Leaderboard";
import QuizGame from "./QuizGame";
import MatchGame from "./MatchGame";
import OrderGame from "./OrderGame";
import CrosswordGame from "./CrosswordGame";
import LinkGame from "./LinkGame";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  const supabase = await createClient();
  const { data: g } = await supabase.from("game_sets").select("id, title, type, grade, topic, data, url").eq("id", id).maybeSingle();
  if (!g) notFound();
  const type = g.type as GameType;
  const preview = me.role !== "student";
  const link = type === "link" ? safeUrl(g.url) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/tro-choi" className="text-sm font-medium text-brand-600">← Danh sách trò chơi</Link>
      <p className="mt-3 text-sm font-semibold text-brand-600">{link ? platformOf(link) : GAME_LABELS[type]} · Lớp {g.grade}{g.topic && ` · ${g.topic}`}</p>
      <h1 className="mt-1 mb-5 text-2xl font-extrabold text-brand-900 sm:text-3xl">{g.title}</h1>

      {type === "link" && (link ? <LinkGame url={link} platform={platformOf(link)} note={(g.data as { note?: string })?.note ?? ""} /> : <div className="panel text-red-700">Đường link của trò chơi này chưa hợp lệ. Em nhắn thầy/cô nhé.</div>)}
      {type === "quiz" && <QuizGame gameId={g.id} preview={preview} />}
      {type === "match" && <MatchGame gameId={g.id} pairs={(g.data as MatchData).pairs} preview={preview} />}
      {type === "order" && <OrderGame gameId={g.id} rounds={(g.data as OrderData).rounds} preview={preview} />}
      {type === "crossword" && <CrosswordGame gameId={g.id} keyWord={(g.data as CrosswordData).key} rows={(g.data as CrosswordData).rows} preview={preview} />}

      {me.role === "student" && type !== "link" && (
        <div className="mt-8">
          <Leaderboard classId={me.class_id} meId={me.id} gameId={g.id} title="Bảng xếp hạng trò này (lớp em)" />
        </div>
      )}
    </div>
  );
}
