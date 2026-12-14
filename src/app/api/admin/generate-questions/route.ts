import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { QUIZ_RULES, buildLessonText, extractJson, sanitizeQuestions } from "@/lib/quiz-gen";

export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return fail("Chỉ giáo viên được dùng chức năng này.", 403);

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key)
    return fail(
      "Web chưa được cài khóa AI. Bạn có thể dùng cách miễn phí bên dưới (dán câu trả lời từ Claude chat), hoặc thêm biến ANTHROPIC_API_KEY trên Vercel rồi Redeploy.",
      503
    );

  const b = (await req.json().catch(() => ({}))) as {
    title?: string;
    grade?: number;
    topic?: string;
    summary?: string;
    content?: string;
    count?: number;
  };
  const count = Math.min(10, Math.max(1, Math.round(Number(b.count) || 5)));
  if (`${b.content ?? ""}${b.summary ?? ""}`.trim().length < 150) return fail("Nội dung bài còn quá ngắn để AI tạo câu hỏi. Hãy nhập thêm nội dung.");

  const lesson = buildLessonText(b);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55_000);
  let res: Response;
  try {
    res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        system: QUIZ_RULES,
        messages: [{ role: "user", content: `<bai_hoc>\n${lesson}\n</bai_hoc>\n\nHãy tạo đúng ${count} câu hỏi trắc nghiệm từ bài trên.` }],
      }),
    });
  } catch {
    return fail("AI trả lời quá lâu hoặc không kết nối được. Bạn thử lại sau ít phút.", 504);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 401) return fail("Khóa AI (ANTHROPIC_API_KEY) không đúng hoặc đã bị thu hồi.", 502);
    if (res.status === 400 && /credit|balance|billing/i.test(detail)) return fail("Tài khoản AI đã hết số dư. Hãy nạp thêm trong trang Console của Anthropic.", 502);
    if (res.status === 429 || res.status >= 500) return fail("AI đang bận. Bạn thử lại sau ít phút.", 503);
    return fail(`AI báo lỗi (${res.status}). Bạn thử lại hoặc báo cho người hỗ trợ.`, 502);
  }

  const data = (await res.json().catch(() => null)) as { content?: { type: string; text?: string }[] } | null;
  const text = (data?.content ?? []).filter((c) => c.type === "text").map((c) => c.text ?? "").join("\n");
  const questions = sanitizeQuestions(extractJson(text), count);
  if (questions.length === 0) return fail("AI trả về kết quả chưa dùng được. Bạn bấm tạo lại một lần nữa.", 502);
  return NextResponse.json({ questions });
}
