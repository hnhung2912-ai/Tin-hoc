import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { isTeacherRequest } from "@/lib/teacher-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeCode, randomPassword, toLoginEmail } from "@/lib/student";

export const maxDuration = 60;

const MAX_ROWS = 300;
const MAX_BYTES = 2 * 1024 * 1024;

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]/g, "");

function pick(row: Record<string, unknown>, names: string[]) {
  for (const k of Object.keys(row)) {
    if (names.includes(slug(k))) return String(row[k] ?? "").trim();
  }
  return "";
}

export async function POST(req: Request) {
  if (!(await isTeacherRequest())) return NextResponse.json({ error: "Chỉ giáo viên được dùng chức năng này." }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Chưa chọn file." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "File quá lớn (tối đa 2 MB)." }, { status: 400 });
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return NextResponse.json({ error: "Chỉ nhận file .xlsx, .xls hoặc .csv." }, { status: 400 });

  let rows: Record<string, unknown>[];
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" });
  } catch {
    return NextResponse.json({ error: "Không đọc được file. Hãy dùng file mẫu." }, { status: 400 });
  }
  if (rows.length === 0) return NextResponse.json({ error: "File không có dòng dữ liệu nào." }, { status: 400 });
  if (rows.length > MAX_ROWS) return NextResponse.json({ error: `Tối đa ${MAX_ROWS} học sinh mỗi lần. Hãy chia nhỏ file.` }, { status: 400 });

  const admin = createAdminClient();
  const classIds = new Map<string, string>();
  const created: { code: string; name: string; className: string; password: string }[] = [];
  const skipped: { code: string; reason: string }[] = [];

  async function classId(name: string) {
    const cached = classIds.get(name);
    if (cached) return cached;
    const { data, error } = await admin.from("classes").upsert({ name }, { onConflict: "name" }).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "Không tạo được lớp");
    classIds.set(name, data.id);
    return data.id as string;
  }

  // Tạo lớp trước (tuần tự) để tránh trùng khi xử lý song song
  const prepared: { code: string; name: string; className: string; password: string; cid: string }[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const rawCode = pick(row, ["mahs", "mahocsinh", "ma"]);
    const name = pick(row, ["hovaten", "hoten", "ten"]);
    const className = pick(row, ["lop"]);
    const code = normalizeCode(rawCode);
    if (!code || !name || !className) {
      skipped.push({ code: rawCode, reason: "Thiếu Mã HS, Họ và tên hoặc Lớp." });
      continue;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(code)) {
      skipped.push({ code: rawCode, reason: "Mã HS chỉ gồm chữ không dấu, số, dấu . _ - (3–32 ký tự)." });
      continue;
    }
    if (seen.has(code)) {
      skipped.push({ code: rawCode, reason: "Trùng mã trong file." });
      continue;
    }
    seen.add(code);
    const given = pick(row, ["matkhau"]);
    if (given && given.length < 6) {
      skipped.push({ code: rawCode, reason: "Mật khẩu phải có ít nhất 6 ký tự." });
      continue;
    }
    try {
      prepared.push({ code, name, className, password: given || randomPassword(), cid: await classId(className) });
    } catch (e) {
      skipped.push({ code: rawCode, reason: e instanceof Error ? e.message : "Lỗi tạo lớp." });
    }
  }

  // Tạo tài khoản theo lô 10 người một lúc
  for (let i = 0; i < prepared.length; i += 10) {
    await Promise.all(
      prepared.slice(i, i + 10).map(async (s) => {
        const { data, error } = await admin.auth.admin.createUser({
          email: toLoginEmail(s.code),
          password: s.password,
          email_confirm: true,
        });
        if (error || !data.user) {
          const exists = /already|registered|exists/i.test(error?.message ?? "");
          skipped.push({ code: s.code, reason: exists ? "Mã HS đã có tài khoản." : error?.message ?? "Không tạo được tài khoản." });
          return;
        }
        const { error: pErr } = await admin.from("profiles").insert({
          id: data.user.id,
          role: "student",
          full_name: s.name,
          student_code: s.code,
          class_id: s.cid,
        });
        if (pErr) {
          await admin.auth.admin.deleteUser(data.user.id); // hoàn tác để không để lại tài khoản mồ côi
          skipped.push({ code: s.code, reason: "Không lưu được hồ sơ: " + pErr.message });
          return;
        }
        created.push({ code: s.code, name: s.name, className: s.className, password: s.password });
      })
    );
  }

  return NextResponse.json({ created, skipped });
}
