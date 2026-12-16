"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { norm } from "@/lib/text";

export type HtmlLessonItem = { id: string; title: string; grade: number; topic: string; description: string };

export default function HtmlLessonList({ lessons, defaultGrade }: { lessons: HtmlLessonItem[]; defaultGrade: number | null }) {
  const grades = useMemo(() => Array.from(new Set(lessons.map((l) => l.grade))).sort((a, b) => a - b), [lessons]);
  const [grade, setGrade] = useState<number | "all">(defaultGrade && grades.includes(defaultGrade) ? defaultGrade : "all");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const nq = norm(q);
    return lessons.filter((l) => (grade === "all" || l.grade === grade) && (!nq || norm(`${l.title} ${l.topic} ${l.description}`).includes(nq)));
  }, [lessons, grade, q]);

  return (
    <div>
      <div className="panel space-y-3">
        <label htmlFor="q" className="label">Tìm bài giảng</label>
        <input id="q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ từ khóa, ví dụ: sắp xếp, mạng…" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn khối lớp">
          {(["all", ...grades] as (number | "all")[]).map((g) => (
            <button key={String(g)} type="button" aria-pressed={grade === g} onClick={() => setGrade(g)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${grade === g ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"}`}>
              {g === "all" ? "Tất cả khối" : `Lớp ${g}`}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-600" role="status">{shown.length} bài giảng</p>
      {shown.length === 0 ? (
        <div className="panel mt-3 text-slate-600">{lessons.length === 0 ? "Thầy/cô chưa đăng bài giảng nào." : "Không có bài nào khớp, em thử đổi bộ lọc nhé."}</div>
      ) : (
        <ul className="mt-3 grid gap-4 md:grid-cols-2">
          {shown.map((l) => (
            <li key={l.id}>
              <Link href={`/bai-giang/${l.id}`} className="panel block h-full transition-colors hover:border-brand-500">
                <p className="text-xs font-semibold text-brand-600">Lớp {l.grade}{l.topic && ` · ${l.topic}`}</p>
                <h2 className="mt-1 text-lg font-bold text-brand-900">🖥️ {l.title}</h2>
                {l.description && <p className="mt-2 line-clamp-3 text-slate-600">{l.description}</p>}
                <p className="mt-3 text-sm font-semibold text-brand-600">Vào học và làm bài →</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
