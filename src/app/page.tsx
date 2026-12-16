import Link from "next/link";
import { getProfile } from "@/lib/auth";

const FEATURES = [
  { href: "/nop-bai", icon: "📤", title: "Nộp bài thực hành", text: "Tải lên file Word, PowerPoint, Excel, ảnh hoặc video. Xem điểm và nhận xét của thầy/cô ngay trên điện thoại.", span: "md:col-span-4" },
  { href: "/kiem-tra", icon: "⏱️", title: "Kiểm tra 15 phút", text: "Làm bài có đếm ngược, xem điểm khi thầy/cô cho phép.", span: "md:col-span-2" },
  { href: "/bai-giang", icon: "🖥️", title: "Bài giảng điện tử", text: "Học và làm bài ngay trong bài giảng tương tác, làm đến đâu web nhớ đến đó.", span: "md:col-span-2" },
  { href: "/kien-thuc", icon: "📚", title: "Kiến thức trọng tâm", text: "Ôn lại ý chính từng bài, tải tài liệu, làm câu hỏi nhanh để tự kiểm tra.", span: "md:col-span-2" },
  { href: "/tro-choi", icon: "🎮", title: "Ôn tập bằng trò chơi", text: "Chơi các trò chơi ôn tập do thầy/cô chọn, học mà vui, nhớ bài lâu hơn.", span: "md:col-span-2" },
  { href: "/hoi-dap", icon: "🤖", title: "Hỏi trợ lý AI", text: "Chưa hiểu bài lúc không có thầy/cô? Hỏi ngay, trợ lý sẽ gợi ý từng bước.", span: "md:col-span-6" },
];

export default async function Home() {
  const profile = await getProfile();
  const name = profile ? profile.nickname || profile.full_name.split(" ").slice(-1)[0] : null;

  return (
    <>
      <section className="pixel-grid bg-brand-700 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              {name ? `Chào ${name}, hôm nay mình học gì?` : "Học Tin học, nộp bài và ôn tập ở một nơi"}
            </h1>
            <p className="mt-4 max-w-md text-lg text-brand-100">
              Nộp bài thực hành, luyện bằng trò chơi, làm kiểm tra 15 phút và hỏi trợ lý khi cần.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {profile ? (
                <Link href="/nop-bai" className="btn-sun">Xem bài cần nộp</Link>
              ) : (
                <Link href="/login" className="btn-sun">Đăng nhập để bắt đầu</Link>
              )}
              {profile && <Link href="/tro-choi" className="btn bg-white/10 text-white hover:bg-white/20">Ôn tập</Link>}
            </div>
          </div>

          {/* Minh họa: một bài nộp đã được chấm */}
          <div aria-hidden className="mx-auto w-full max-w-sm rounded-2xl bg-white p-5 text-ink shadow-2xl">
            <div className="flex items-center gap-2 border-b border-brand-100 pb-3 text-xs text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-sun-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <span className="ml-2">Bài thực hành</span>
            </div>
            <p className="mt-4 font-bold">Định dạng văn bản</p>
            <p className="text-sm text-slate-500">baitap_dinh_dang.docx · 214 KB</p>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50 p-3">
              <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">Đã nộp</span>
              <span className="text-2xl font-extrabold text-brand-700">9,0</span>
            </div>
            <p className="mt-3 text-sm text-slate-600">“Trình bày gọn, nhớ căn lề đều hai bên nhé.”</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-extrabold text-brand-900">Em có thể làm gì ở đây?</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-6">
          {FEATURES.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              className={`panel block transition-colors hover:border-brand-500 ${f.span}`}
            >
              <div className="text-3xl" aria-hidden>{f.icon}</div>
              <h3 className="mt-3 text-lg font-bold text-brand-900">{f.title}</h3>
              <p className="mt-1 text-slate-600">{f.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
