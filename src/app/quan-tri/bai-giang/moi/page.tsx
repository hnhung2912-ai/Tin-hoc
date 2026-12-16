import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import HtmlLessonEditor from "../HtmlLessonEditor";

export default async function NewLecture() {
  await requireTeacher();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/bai-giang" className="text-sm font-medium text-brand-600">← Danh sách bài giảng</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Đăng bài giảng điện tử</h1>
      <HtmlLessonEditor />
    </div>
  );
}
