import { norm, stripDiacritics } from "./text";

export type GameType = "quiz" | "match" | "order" | "crossword" | "link";
export const GAME_LABELS: Record<GameType, string> = {
  quiz: "Trắc nghiệm tính giờ",
  match: "Ghép cặp",
  order: "Sắp xếp các bước",
  crossword: "Ô chữ",
  link: "Trò chơi gắn link",
};
export const GAME_ICONS: Record<GameType, string> = { quiz: "⚡", match: "🧩", order: "🔢", crossword: "🔤", link: "🔗" };

export type QuizData = { count: number; seconds: number };
export type MatchData = { pairs: { a: string; b: string }[] };
export type OrderData = { rounds: { prompt: string; steps: string[] }[] };
export type CrosswordData = { key: string; rows: { clue: string; answer: string; keyIndex: number }[] };

const lines = (t: string) => t.replace(/\r/g, "").split("\n").map((l) => l.trim());

export function parseMatch(text: string): MatchData {
  const pairs: MatchData["pairs"] = [];
  lines(text).forEach((l, i) => {
    if (!l) return;
    const k = l.indexOf("|");
    const a = k < 0 ? "" : l.slice(0, k).trim();
    const b = k < 0 ? "" : l.slice(k + 1).trim();
    if (!a || !b) throw new Error(`Dòng ${i + 1} chưa đúng dạng "Thuật ngữ | Định nghĩa".`);
    if (a.length > 120 || b.length > 200) throw new Error(`Dòng ${i + 1} quá dài.`);
    pairs.push({ a, b });
  });
  if (pairs.length < 3 || pairs.length > 12) throw new Error("Cần từ 3 đến 12 cặp.");
  return { pairs };
}
export const matchToText = (d: MatchData) => d.pairs.map((p) => `${p.a} | ${p.b}`).join("\n");

export function parseOrder(text: string): OrderData {
  const blocks = text.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length < 1 || blocks.length > 5) throw new Error("Cần từ 1 đến 5 vòng (các vòng cách nhau bằng một dòng trống).");
  const rounds = blocks.map((b, i) => {
    const ls = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const [prompt, ...steps] = ls;
    if (steps.length < 3 || steps.length > 8) throw new Error(`Vòng ${i + 1}: cần từ 3 đến 8 bước (dòng đầu là đề bài).`);
    if (prompt.length > 200 || steps.some((s) => s.length > 200)) throw new Error(`Vòng ${i + 1}: có dòng quá dài.`);
    return { prompt, steps };
  });
  return { rounds };
}
export const orderToText = (d: OrderData) => d.rounds.map((r) => [r.prompt, ...r.steps].join("\n")).join("\n\n");

const letters = (s: string) => Array.from(s.normalize("NFC").replace(/[^\p{L}\p{N}]/gu, "").toUpperCase());
const base = (c: string) => stripDiacritics(c).toUpperCase();

export function parseCrossword(text: string): CrosswordData {
  const ls = lines(text).filter(Boolean);
  const m = ls[0]?.match(/^[^:]+:\s*(.+)$/);
  if (!m || !/^tu khoa/.test(norm(ls[0]))) throw new Error('Dòng đầu phải có dạng "Từ khóa: TÊNTỪKHÓA".');
  const key = letters(m[1]);
  if (key.length < 3 || key.length > 12) throw new Error("Từ khóa cần từ 3 đến 12 chữ cái.");
  const rowLines = ls.slice(1);
  if (rowLines.length !== key.length) throw new Error(`Từ khóa có ${key.length} chữ cái nên cần đúng ${key.length} hàng (hiện có ${rowLines.length}).`);

  const rows = rowLines.map((l, i) => {
    const k = l.indexOf("|");
    const clue = k < 0 ? "" : l.slice(0, k).trim();
    const ans = k < 0 ? [] : letters(l.slice(k + 1));
    if (!clue || ans.length === 0) throw new Error(`Hàng ${i + 1} chưa đúng dạng "Gợi ý | Đáp án".`);
    if (ans.length > 16) throw new Error(`Hàng ${i + 1}: đáp án tối đa 16 chữ cái.`);
    const keyIndex = ans.findIndex((c) => base(c) === base(key[i]));
    if (keyIndex < 0) throw new Error(`Hàng ${i + 1}: đáp án "${ans.join("")}" phải chứa chữ "${key[i]}" (chữ thứ ${i + 1} của từ khóa).`);
    return { clue: clue.slice(0, 200), answer: ans.join(""), keyIndex };
  });
  return { key: key.join(""), rows };
}
export const crosswordToText = (d: CrosswordData) => `Từ khóa: ${d.key}\n` + d.rows.map((r) => `${r.clue} | ${r.answer}`).join("\n");

/** Điểm tối đa có thể đạt: máy chủ dùng để loại các điểm bất thường */
export function maxScore(type: GameType, data: unknown): number {
  if (type === "match") return ((data as MatchData).pairs?.length ?? 0) * 100 + 300;
  if (type === "order") return ((data as OrderData).rounds?.length ?? 0) * 100;
  if (type === "crossword") return ((data as CrosswordData).rows?.length ?? 0) * 100 + 200;
  return 0;
}

export type LinkData = { note?: string };

/** Chỉ nhận đường link https hợp lệ, trả về null nếu không đúng */
export function safeUrl(raw: unknown): string | null {
  try {
    const u = new URL(String(raw ?? "").trim());
    return u.protocol === "https:" && u.toString().length <= 500 ? u.toString() : null;
  } catch {
    return null;
  }
}

const PLATFORMS: [RegExp, string][] = [
  [/(^|\.)wordwall\.net$/, "Wordwall"],
  [/(^|\.)learningapps\.org$/, "LearningApps"],
  [/(^|\.)quizizz\.com$|(^|\.)wayground\.com$/, "Quizizz"],
  [/(^|\.)kahoot\.(it|com)$/, "Kahoot!"],
  [/(^|\.)blooket\.com$/, "Blooket"],
  [/(^|\.)baamboozle\.com$/, "Baamboozle"],
  [/(^|\.)educaplay\.com$/, "Educaplay"],
  [/(^|\.)quizlet\.com$/, "Quizlet"],
  [/(^|\.)gimkit\.com$/, "Gimkit"],
  [/(^|\.)genial\.ly$|(^|\.)genially\.com$/, "Genially"],
  [/(^|\.)liveworksheets\.com$/, "Liveworksheets"],
  [/(^|\.)canva\.com$/, "Canva"],
  [/(^|\.)h5p\.(org|com)$/, "H5P"],
  [/(^|\.)wheelofnames\.com$/, "Wheel of Names"],
];

/** Đoán tên nền tảng từ đường link để hiển thị cho học sinh */
export function platformOf(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === "docs.google.com" && url.includes("/forms")) return "Google Forms";
    for (const [re, name] of PLATFORMS) if (re.test(host)) return name;
    return host.replace(/^www\./, "");
  } catch {
    return "";
  }
}
