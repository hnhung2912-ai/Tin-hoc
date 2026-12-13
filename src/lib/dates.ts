const TZ = "Asia/Ho_Chi_Minh";

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("vi-VN", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function fmtScore(n: number | null | undefined) {
  if (n === null || n === undefined) return "";
  return String(n).replace(".", ",");
}
