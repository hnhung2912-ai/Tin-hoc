"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { useRouter } from "next/navigation";

type Created = { code: string; name: string; className: string; password: string };
type Result = { created: Created[]; skipped: { code: string; reason: string }[] };

export default function ImportPanel() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  function downloadTemplate() {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Mã HS", "Họ và tên", "Lớp", "Mật khẩu"],
      ["hs6a1001", "Nguyễn Văn An", "6A1", ""],
      ["hs6a1002", "Trần Thị Bình", "6A1", ""],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách");
    XLSX.writeFile(wb, "mau_danh_sach_hoc_sinh.xlsx");
  }

  function downloadAccounts() {
    if (!result) return;
    const ws = XLSX.utils.aoa_to_sheet([
      ["Mã HS", "Họ và tên", "Lớp", "Mật khẩu"],
      ...result.created.map((c) => [c.code, c.name, c.className, c.password]),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tài khoản");
    XLSX.writeFile(wb, "tai_khoan_hoc_sinh.xlsx");
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setResult(null);
    const fd = new FormData(e.currentTarget);
    if (!(fd.get("file") as File)?.size) return setError("Hãy chọn file Excel trước.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/import-students", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không nhập được danh sách.");
      setResult(data);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2 className="text-lg font-bold">Nhập danh sách học sinh từ Excel</h2>
      <p className="mt-1 text-slate-600">
        File cần có các cột: <b>Mã HS</b>, <b>Họ và tên</b>, <b>Lớp</b>. Cột <b>Mật khẩu</b> để trống thì hệ thống tự tạo mật khẩu ngẫu nhiên.
        Tối đa 300 học sinh mỗi lần.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input type="file" name="file" accept=".xlsx,.xls,.csv" className="input !py-2 sm:max-w-sm" />
        <button className="btn-primary" disabled={busy}>{busy ? "Đang tạo tài khoản…" : "Nhập danh sách"}</button>
        <button type="button" className="btn-ghost" onClick={downloadTemplate}>Tải file mẫu</button>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {result && (
        <div className="mt-4 space-y-3 rounded-xl bg-brand-50 p-4 text-sm">
          <p>Đã tạo <b>{result.created.length}</b> tài khoản{result.skipped.length > 0 && <>, bỏ qua <b>{result.skipped.length}</b> dòng</>}.</p>
          {result.created.length > 0 && (
            <>
              <button className="btn-sun" onClick={downloadAccounts}>Tải danh sách tài khoản và mật khẩu (.xlsx)</button>
              <p className="text-slate-600">Hãy tải ngay: mật khẩu chỉ hiện ở lần này, về sau chỉ có thể đặt lại.</p>
            </>
          )}
          {result.skipped.length > 0 && (
            <ul className="list-disc pl-5 text-slate-700">
              {result.skipped.slice(0, 20).map((s, i) => (
                <li key={i}>{s.code || "(trống)"}: {s.reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
