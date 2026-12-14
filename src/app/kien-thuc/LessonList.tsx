"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import BookmarkButton from "./BookmarkButton";

export type LessonItem = {
  id: string;
  title: string;
  grade: number;
  topic: string;
  summary: string;
  questions: number;
  files: number;
};

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function LessonList({
  lessons,
  marked: initialMarked,
  defaultGrade,
  canBookmark,
}: {
  lessons: LessonItem[];
  marked: string[];
  defaultGrade: number | null;
  canBookmark: boolean;
}) {
  const grades = useMemo(() => Array.from(new Set(lessons.map((l) => l.grade))).sort((a, b) => a - b), [lessons]);
  const [grade, setGrade] = useState<number | "all">(defaultGrade && grades.includes(defaultGrade) ? defaultGrade : "all");
  const [topic, setTopic] = useState("all");
  const [q, setQ] = useState("");
  const [onlyMarked, setOnlyMarked] = useState(false);
  const [marked, setMarked] = useState(new Set(initialMarked));

  const topics = useMemo(
    () => Array.from(new Set(lessons.filter((l) => grade === "all" || l.grade === grade).map((l) => l.topic).filter(Boolean))),
    [lessons, grade]
  );

  const shown = useMemo(() => {
    const nq = norm(q.trim());
    return lessons.filter(
      (l) =>
        (grade === "all" || l.grade === grade) &&
        (topic === "all" || l.topic === topic) &&
        (!onlyMarked || marked.has(l.id)) &&
        (!nq || norm(`${l.title} ${l.topic} ${l.summary}`).includes(nq))
    );
  }, [lessons, grade, topic, q, onlyMarked, marked]);

  return (
    <div>
      <div className="panel space-y-4">
        <div>
          <label htmlFor="q" className="label">Tìm bài học</label>
          <input id="q" value={q} onChange={(e) => setQ(e.target.value)} className="input" placeholder="Gõ từ khóa, ví dụ: mạng, bảng tính…" />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chọn khối lớp">
          {(["all", ...grades] as (number | "all")[]).map((g) => (
            <button
              key={String(g)}
              type="button"
              onClick={() => {
                setGrade(g);
                setTopic("all");
              }}
              aria-pressed={grade === g}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${grade === g ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"}`}
            >
              {g === "all" ? "Tất cả khối" : `Lớp ${g}`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {topics.length > 0 && (
            <div className="min-w-56 flex-1">
              <label htmlFor="topic" className="sr-only">Chủ đề</label>
              <select id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="input">
                <option value="all">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          )}
          {canBookmark && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={onlyMarked} onChange={(e) => setOnlyMarked(e.target.checked)} />
              Chỉ hiện bài cần ôn lại ({marked.size})
            </label>
          )}
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-600" role="status">{shown.length} bài học</p>

      {shown.length === 0 ? (
        <div className="panel mt-3 text-slate-600">
          {lessons.length === 0 ? "Thầy/cô chưa đăng bài nào." : "Không có bài nào khớp. Em thử bỏ bớt bộ lọc hoặc đổi từ khóa."}
        </div>
      ) : (
        <ul className="mt-3 grid gap-4 md:grid-cols-2">
          {shown.map((l) => (
            <li key={l.id} className="panel flex flex-col">
              <p className="text-xs font-semibold text-brand-600">
                Lớp {l.grade}
                {l.topic && ` · ${l.topic}`}
              </p>
              <Link href={`/kien-thuc/${l.id}`} className="mt-1 text-lg font-bold text-brand-900 hover:text-brand-600 hover:underline">
                {l.title}
              </Link>
              {l.summary && <p className="mt-2 line-clamp-3 text-slate-600">{l.summary}</p>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                <p className="flex gap-2 text-xs text-slate-500">
                  {l.questions > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5">❓ {l.questions} câu hỏi</span>}
                  {l.files > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5">📎 {l.files} tệp</span>}
                </p>
                {canBookmark && (
                  <BookmarkButton
                    lessonId={l.id}
                    initial={marked.has(l.id)}
                    compact
                    onChange={(m) =>
                      setMarked((prev) => {
                        const n = new Set(prev);
                        if (m) n.add(l.id);
                        else n.delete(l.id);
                        return n;
                      })
                    }
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
