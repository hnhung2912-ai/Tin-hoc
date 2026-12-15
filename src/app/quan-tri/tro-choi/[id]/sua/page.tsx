import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { crosswordToText, matchToText, orderToText, type CrosswordData, type GameType, type MatchData, type OrderData, type QuizData } from "@/lib/games";
import GameEditor from "../../GameEditor";
import LinkGameEditor from "../../LinkGameEditor";

export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  await requireTeacher();
  const { id } = await params;
  const supabase = await createClient();
  const { data: g } = await supabase.from("game_sets").select("id, title, type, grade, topic, published, data, url").eq("id", id).maybeSingle();
  if (!g) notFound();
  const type = g.type as GameType;
  if (type === "link") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Link href="/quan-tri/tro-choi" className="text-sm font-medium text-brand-600">← Danh sách trò chơi</Link>
        <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Sửa trò chơi</h1>
        <LinkGameEditor initial={{ id: g.id, title: g.title, grade: g.grade, topic: g.topic, published: g.published, url: g.url ?? "", note: (g.data as { note?: string })?.note ?? "" }} />
      </div>
    );
  }
  const text = type === "match" ? matchToText(g.data as MatchData) : type === "order" ? orderToText(g.data as OrderData) : type === "crossword" ? crosswordToText(g.data as CrosswordData) : "";
  const q = g.data as Partial<QuizData>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/tro-choi" className="text-sm font-medium text-brand-600">← Danh sách trò chơi</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Sửa trò chơi</h1>
      <GameEditor initial={{ id: g.id, title: g.title, type, grade: g.grade, topic: g.topic, published: g.published, text, count: q.count ?? 10, seconds: q.seconds ?? 20 }} />
    </div>
  );
}
