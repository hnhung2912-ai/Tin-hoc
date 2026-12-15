import Link from "next/link";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import BankManager, { type BankItem } from "./BankManager";

export default async function BankPage() {
  await requireTeacher();
  const supabase = await createClient();
  const { data } = await supabase
    .from("bank_questions")
    .select("id, grade, topic, question, options, correct_index, explanation")
    .order("created_at", { ascending: false })
    .limit(2000);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Ngân hàng câu hỏi</h1>
        <div className="flex gap-2">
          <Link href="/quan-tri" className="btn-ghost">← Trang quản trị</Link>
          <Link href="/quan-tri/kiem-tra/moi" className="btn-primary">Tạo bài kiểm tra</Link>
        </div>
      </div>
      <p className="text-slate-600">Câu hỏi ở đây dùng để tạo bài kiểm tra 15 phút và cho trò chơi trắc nghiệm tính giờ.</p>
      <BankManager items={(data ?? []) as BankItem[]} />
    </div>
  );
}
