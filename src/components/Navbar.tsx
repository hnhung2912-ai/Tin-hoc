"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/login/actions";

type NavUser = { name: string; role: "student" | "teacher"; className: string | null } | null;

const LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/kien-thuc", label: "Kiến thức" },
  { href: "/bai-giang", label: "Bài giảng" },
  { href: "/tro-choi", label: "Trò chơi" },
  { href: "/kiem-tra", label: "Kiểm tra 15 phút" },
  { href: "/nop-bai", label: "Nộp bài" },
  { href: "/hoi-dap", label: "Hỏi đáp AI" },
];

export default function Navbar({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = user?.role === "teacher" ? [...LINKS, { href: "/quan-tri", label: "Quản trị" }] : LINKS;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-extrabold text-brand-700" onClick={() => setOpen(false)}>
          <span aria-hidden className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500 text-white"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></svg></span>
          <span className="leading-tight">Tin học số<span className="block text-xs font-medium text-slate-500">Dành cho học sinh THCS</span></span>
        </Link>

        {/* Menu máy tính */}
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Menu chính">
          {user &&
            links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {l.label}
              </Link>
            ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="hidden text-right text-sm leading-tight sm:block">
                <div className="font-semibold">{user.name}</div>
                <div className="text-xs text-slate-500">{user.role === "teacher" ? "Giáo viên" : `Lớp ${user.className ?? "—"}`}</div>
              </div>
              <form action={logout}>
                <button className="btn-ghost !px-3 !py-2">Đăng xuất</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-primary">Đăng nhập</Link>
          )}
          {user && (
            <button
              className="grid h-10 w-10 place-items-center rounded-xl border border-brand-200 xl:hidden"
              aria-label={open ? "Đóng menu" : "Mở menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="text-xl leading-none">{open ? "✕" : "☰"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Menu điện thoại */}
      {user && open && (
        <nav className="border-t border-brand-100 bg-white px-4 py-2 xl:hidden" aria-label="Menu chính">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-3 text-base font-medium ${
                isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-700"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
