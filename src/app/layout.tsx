import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import ChatFab from "@/components/ChatFab";
import { getProfile } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Tin học THCS – Nộp bài, ôn tập, kiểm tra",
  description: "Nộp bài thực hành, ôn tập bằng trò chơi, kiểm tra 15 phút và hỏi đáp với trợ lý AI môn Tin học.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0672E1",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  const user = profile
    ? { name: profile.nickname || profile.full_name, role: profile.role, className: profile.classes?.name ?? null }
    : null;

  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen">
        <Navbar user={user} />
        <main>{children}</main>
        {user && <ChatFab />}
        <footer className="mt-16 border-t border-brand-100 bg-white py-6 text-center text-sm text-slate-500">
          Website học tập môn Tin học · Học sinh không chia sẻ mật khẩu cho bất kỳ ai.
        </footer>
      </body>
    </html>
  );
}
