import { NextResponse } from "next/server";
import { getApiProfile } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const me = await getApiProfile();
  if (!me || me.role !== "teacher") return fail("Chỉ giáo viên được tạo đề.", 403);

  const b = (await req.json().catch(() => ({}))) as {
    title?: string;
    classIds?: string[];
    durationMin?: number;
    openAt?: string;
    closeAt?: string;
    maxAttempts?: number;
    showAnswers?: string;
    shuffle?: boolean;
    questionIds?: string[];
  };
  const title = String(b.title ?? "").trim();
  const classIds = Array.isArray(b.classIds) ? b.classIds : [];
  const qids = Array.isArray(b.questionIds) ? Array.from(new Set(b.questionIds)) : [];
  const duration = Math.round(Number(b.durationMin));
  const attempts = Math.round(Number(b.maxAttempts ?? 1));
  const open = new Date(String(b.openAt ?? ""));
  const close = new Date(String(b.closeAt ?? ""));
  const show = ["never", "after_submit", "after_close"].includes(String(b.showAnswers)) ? String(b.showAnswers) : "after_submit";

  if (!title || title.length > 200) return fail("Tên bài kiểm tra cần từ 1 đến 200 ký tự.");
  if (classIds.length === 0) return fail("Hãy chọn ít nhất một lớp.");
  if (!(duration >= 1 && duration <= 180)) return fail("Thời gian làm bài phải từ 1 đến 180 phút.");
  if (!(attempts >= 1 && attempts <= 10)) return fail("Số lần làm bài phải từ 1 đến 10.");
  if (isNaN(open.getTime()) || isNaN(close.getTime()) || close <= open) return fail("Giờ đóng bài phải sau giờ mở bài.");
  if (qids.length < 1 || qids.length > 60) return fail("Hãy chọn từ 1 đến 60 câu hỏi.");

  const admin = createAdminClient();
  const { data: found } = await admin.from("classes").select("id").in("id", classIds);
  const classes = (found ?? []).map((c) => c.id as string);
  if (!classes.length) return fail("Không tìm thấy lớp đã chọn.");

  const { data: bank } = await admin
    .from("bank_questions")
    .select("id, question, options, correct_index, explanation")
    .in("id", qids);
  const byId = new Map((bank ?? []).map((q) => [q.id as string, q]));
  const picked = qids.map((id) => byId.get(id)).filter(Boolean) as NonNullable<ReturnType<typeof byId.get>>[];
  if (picked.length === 0) return fail("Không tìm thấy câu hỏi đã chọn trong ngân hàng.");

  let created = 0;
  for (const class_id of classes) {
    const { data: exam, error } = await admin
      .from("exams")
      .insert({
        title,
        class_id,
        duration_min: duration,
        open_at: open.toISOString(),
        close_at: close.toISOString(),
        max_attempts: attempts,
        show_answers: show,
        shuffle: b.shuffle !== false,
        created_by: me.id,
      })
      .select("id")
      .single();
    if (error || !exam) return fail("Không tạo được bài kiểm tra: " + (error?.message ?? ""), 500);

    const { error: qErr } = await admin.from("exam_questions").insert(
      picked.map((q, i) => ({
        exam_id: exam.id,
        question: q.question,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation ?? "",
        position: i,
      }))
    );
    if (qErr) {
      await admin.from("exams").delete().eq("id", exam.id);
      return fail("Không lưu được câu hỏi của đề: " + qErr.message, 500);
    }
    created++;
  }
  return NextResponse.json({ ok: true, count: created, questions: picked.length });
}
