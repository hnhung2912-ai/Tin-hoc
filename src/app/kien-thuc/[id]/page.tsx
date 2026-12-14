import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/dates";
import { formatSize } from "@/lib/files";
import RichText from "@/lib/richtext";
import BookmarkButton from "../BookmarkButton";
import QuickQuiz, { type QuizQuestion } from "./QuickQuiz";

type FileRow = { id: string; file_path: string; file_name: string; file_size: number | null; is_image: boolean; is_video: boolean };

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  const supabase = await createClient();

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, title, grade, topic, summary, content, published, updated_at")
    .eq("id", id)
    .maybeSingle();
  if (!lesson) notFound();

  const [{ data: fileData }, { data: questions }, { data: mark }] = await Promise.all([
    supabase.from("lesson_files").select("id, file_path, file_name, file_size, is_image, is_video").eq("lesson_id", id).order("created_at"),
    supabase.from("lesson_questions").select("question, options, correct_index, explanation").eq("lesson_id", id).order("position"),
    supabase.from("lesson_bookmarks").select("lesson_id").eq("lesson_id", id).maybeSingle(),
  ]);

  const files = (fileData ?? []) as FileRow[];
  const { data: signed } = files.length
    ? await supabase.storage.from("knowledge").createSignedUrls(files.map((f) => f.file_path), 3600)
    : { data: [] as { signedUrl: string }[] };
  const withUrl = files.map((f, i) => ({ ...f, url: signed?.[i]?.signedUrl ?? "" })).filter((f) => f.url);

  const images = withUrl.filter((f) => f.is_image);
  const videos = withUrl.filter((f) => f.is_video);
  const attachments = withUrl.filter((f) => !f.is_image && !f.is_video);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/kien-thuc" className="text-sm font-medium text-brand-600">← Tất cả bài học</Link>

      <p className="mt-4 text-sm font-semibold text-brand-600">
        Lớp {lesson.grade}
        {lesson.topic && ` · ${lesson.topic}`}
        {!lesson.published && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-amber-700">Bản nháp</span>}
      </p>
      <h1 className="mt-1 text-2xl font-extrabold text-brand-900 sm:text-3xl">{lesson.title}</h1>
      <p className="mt-1 text-xs text-slate-500">Cập nhật {fmtDateTime(lesson.updated_at)}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {me.role === "student" && <BookmarkButton lessonId={lesson.id} initial={!!mark} />}
        {me.role === "teacher" && (
          <Link href={`/quan-tri/kien-thuc/${lesson.id}/sua`} className="btn-ghost">Sửa bài này</Link>
        )}
      </div>

      {lesson.summary && (
        <div className="mt-6 rounded-2xl border-l-4 border-brand-500 bg-brand-50 p-4">
          <p className="text-sm font-bold text-brand-700">Ý chính</p>
          <p className="mt-1 whitespace-pre-line">{lesson.summary}</p>
        </div>
      )}

      {lesson.content && (
        <div className="panel mt-6">
          <RichText text={lesson.content} />
        </div>
      )}

      {images.length > 0 && (
        <section className="mt-8" aria-label="Hình minh họa">
          <h2 className="text-xl font-extrabold text-brand-900">Hình minh họa</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {images.map((f) => (
              <figure key={f.id} className="overflow-hidden rounded-2xl border border-brand-100 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.file_name} className="h-auto w-full" loading="lazy" />
                <figcaption className="px-3 py-2 text-xs text-slate-500">{f.file_name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {videos.length > 0 && (
        <section className="mt-8" aria-label="Video">
          <h2 className="text-xl font-extrabold text-brand-900">Video</h2>
          <div className="mt-3 space-y-4">
            {videos.map((f) => (
              <video key={f.id} src={f.url} controls preload="metadata" className="w-full rounded-2xl bg-black" aria-label={f.file_name} />
            ))}
          </div>
        </section>
      )}

      {attachments.length > 0 && (
        <section className="mt-8" aria-label="Tài liệu tải về">
          <h2 className="text-xl font-extrabold text-brand-900">Tài liệu tải về</h2>
          <ul className="mt-3 space-y-2">
            {attachments.map((f) => (
              <li key={f.id}>
                <a href={f.url} download={f.file_name} className="panel flex items-center justify-between !p-3 font-medium text-brand-700 hover:border-brand-500">
                  <span>📎 {f.file_name}</span>
                  <span className="text-sm text-slate-500">{formatSize(f.file_size)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <QuickQuiz questions={(questions ?? []) as QuizQuestion[]} />
    </article>
  );
}
