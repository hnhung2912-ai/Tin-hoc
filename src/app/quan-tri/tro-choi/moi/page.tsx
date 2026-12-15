import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import LinkGameEditor from "../LinkGameEditor";

export default async function NewGame() {
  await requireTeacher();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/quan-tri/tro-choi" className="text-sm font-medium text-brand-600">← Danh sách trò chơi</Link>
      <h1 className="mt-3 mb-6 text-2xl font-extrabold text-brand-900 sm:text-3xl">Thêm trò chơi bằng link</h1>
      <LinkGameEditor />
    </div>
  );
}
