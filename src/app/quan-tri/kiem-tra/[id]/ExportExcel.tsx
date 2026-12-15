"use client";

import * as XLSX from "xlsx";

export type ResultRow = { code: string; name: string; attempts: number; score: number | null; correct: number | null; total: number | null; at: string; status: string };

export default function ExportExcel({ rows, fileName }: { rows: ResultRow[]; fileName: string }) {
  function run() {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Mã HS", "Họ và tên", "Số lần làm", "Điểm cao nhất", "Số câu đúng", "Tổng số câu", "Nộp lúc", "Trạng thái"],
      ...rows.map((r) => [r.code, r.name, r.attempts, r.score ?? "", r.correct ?? "", r.total ?? "", r.at, r.status]),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Kết quả");
    XLSX.writeFile(wb, `${fileName.replace(/[^\p{L}\p{N}]+/gu, "_")}.xlsx`);
  }
  return <button type="button" className="btn-sun" onClick={run}>Tải bảng điểm (.xlsx)</button>;
}
