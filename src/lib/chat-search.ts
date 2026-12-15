import { norm } from "./text";

const STOP = new Set(
  "la va cua co khong cho mot cac nhung nay do de trong voi duoc nhu the nao gi sao bao nhieu em minh hay thi ma o tren duoi tu den khi neu hoc bai ve lam tai vi sao giup giai thich".split(" ")
);

export const tokens = (s: string) => norm(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 2 && !STOP.has(t));

export type LessonDoc = { id: string; title: string; grade: number; topic: string; summary: string; content: string };
export type Hit = { id: string; title: string; excerpt: string; score: number };

/** Tìm các bài học liên quan nhất tới câu hỏi bằng so khớp từ khóa (miễn phí, không cần AI) */
export function searchLessons(query: string, docs: LessonDoc[], limit = 3): Hit[] {
  const qt = Array.from(new Set(tokens(query)));
  if (qt.length === 0) return [];
  const hits: Hit[] = [];

  for (const d of docs) {
    const title = norm(d.title);
    const topic = norm(d.topic);
    const summary = norm(d.summary);
    const content = norm(d.content.slice(0, 8000));
    let score = 0;
    for (const t of qt) {
      if (title.includes(t)) score += 5;
      if (topic.includes(t)) score += 2;
      if (summary.includes(t)) score += 2;
      if (content.includes(t)) score += 1;
    }
    if (score < 2) continue;

    // đoạn văn khớp nhất
    const paras = d.content.split(/\n+/).map((p) => p.trim()).filter((p) => p.length > 20);
    let best = d.summary;
    let bestScore = 0;
    for (const p of paras) {
      const np = norm(p);
      const s = qt.reduce((n, t) => n + (np.includes(t) ? 1 : 0), 0);
      if (s > bestScore) {
        bestScore = s;
        best = p;
      }
    }
    hits.push({ id: d.id, title: d.title, excerpt: (best || d.summary).slice(0, 700), score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
