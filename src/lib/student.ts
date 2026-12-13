const DOMAIN = process.env.STUDENT_EMAIL_DOMAIN || "hs.tinhoc.edu.vn";

/** Chuẩn hóa mã học sinh: bỏ khoảng trắng, chữ thường. */
export function normalizeCode(code: string) {
  return code.trim().toLowerCase().replace(/\s+/g, "");
}

/** Học sinh nhập mã → email nội bộ; giáo viên nhập email thật → giữ nguyên. */
export function toLoginEmail(input: string) {
  const v = input.trim();
  if (v.includes("@")) return v.toLowerCase();
  return `${normalizeCode(v)}@${DOMAIN}`;
}

export function randomPassword(len = 8) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789"; // bỏ ký tự dễ nhầm: l, o, 0, 1
  const arr = new Uint32Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
}
