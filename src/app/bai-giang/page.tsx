import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import HtmlLessonList, { type HtmlLessonItem } from "./HtmlLessonList";

export default async function LecturesPage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("html_lessons")
    .select("id, title, grade, topic, description")
    .eq("published", true)
    .order("grade")
    .order("title")
    .limit(300);

  const m = me.classes?.name?.match(/^\d{1,2}/);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Bài giảng điện tử</h1>
        {me.role === "teacher" && <Link href="/quan-tri/bai-giang" className="btn-primary">Quản lý bài giảng</Link>}
      </div>
      <p className="mt-1 mb-6 text-slate-600">Học và làm bài ngay trong bài giảng. Em làm đến đâu, web nhớ đến đó, lần sau vào học tiếp.</p>
      <HtmlLessonList lessons={(data ?? []) as HtmlLessonItem[]} defaultGrade={m ? Number(m[0]) : null} />
    </div>
  );
}
