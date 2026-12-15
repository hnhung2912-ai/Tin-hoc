import { requireProfile } from "@/lib/auth";
import ChatPanel from "@/components/ChatPanel";

export default async function AskPage() {
  await requireProfile();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Hỏi đáp với trợ lý</h1>
      <p className="mt-1 mb-5 text-slate-600">Chưa hiểu bài lúc không có thầy/cô? Hỏi ngay. Trợ lý sẽ ưu tiên dựa vào các bài kiến thức thầy/cô đã đăng và gợi ý từng bước để em tự làm bài.</p>
      <div className="panel">
        <ChatPanel tall />
      </div>
    </div>
  );
}
