"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/client";
import { norm } from "@/lib/text";

export type BankItem = { id: string; grade: number; topic: string; question: string; options: string[]; correct_index: number; explanation: string };
type NewQ = { grade: number; topic: string; question: string; options: string[]; correct_index: number; explanation: string };

const LETTERS = ["A", "B", "C", "D"];
const slug = (s: string) => norm(s).replace(/[^a-z0-9]/g, "");

export default function BankManager({ items }: { items: BankItem[] }) {
  const router = useRouter();
  const [grade, setGrade] = useState<"all" | number>("all");
  const [q, setQ] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // form thêm một câu
  const [fGrade, setFGrade] = useState("6");
  const [fTopic, setFTopic] = useState("");
  const [fQ, setFQ] = useState("");
  const [fOpts, setFOpts] = useState(["", "", "", ""]);
  const [fCorrect, setFCorrect] = useState(0);
  const [fExp, setFExp] = useState("");

  const grades = useMemo(() => Array.from(new Set(items.map((i) => i.grade))).sort((a, b) => a - b), [items]);
  const shown = useMemo(() => {
    const nq = norm(q);
    return items.filter((i) => (grade === "all" || i.grade === grade) && (!nq || norm(`${i.question} ${i.topic}`).includes(nq)));
  }, [items, grade, q]);

  async function insertRows(rows: NewQ[]) {
    const supabase = createClient();
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await supabase.from("bank_questions").insert(rows.slice(i, i + 200));
      if (error) throw new Error(error.message);
    }
  }

  async function addOne() {
    setMsg(null);
    const kept: { t: string; ok: boolean }[] = [];
    fOpts.forEach((o, k) => o.trim() && kept.push({ t: o.trim().slice(0, 200), ok: k === fCorrect }));
    if (!fQ.trim()) return setMsg({ ok: false, text: "Hãy nhập nội dung câu hỏi." });
    if (kept.length < 2) return setMsg({ ok: false, text: "Cần ít nhất 2 đáp án." });
    if (!kept.some((k) => k.ok)) return setMsg({ ok: false, text: "Ô được chọn là đáp án đúng đang để trống." });
    setBusy(true);
    try {
      await insertRows([{ grade: Number(fGrade), topic: fTopic.trim(), question: fQ.trim().slice(0, 600), options: kept.map((k) => k.t), correct_index: kept.findIndex((k) => k.ok), explanation: fExp.trim().slice(0, 600) }]);
      setFQ("");
      setFOpts(["", "", "", ""]);
      setFCorrect(0);
      setFExp("");
      setMsg({ ok: true, text: "Đã thêm câu hỏi." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: "Không lưu được: " + (e instanceof Error ? e.message : "") });
    } finally {
      setBusy(false);
    }
  }

  function template() {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Khối", "Chủ đề", "Câu hỏi", "A", "B", "C", "D", "Đáp án", "Giải thích"],
      [6, "Máy tính và cộng đồng", "CPU là gì?", "Bộ xử lý trung tâm", "Bộ nhớ trong", "Màn hình", "Chuột", "A", "CPU xử lý các lệnh của máy tính."],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Câu hỏi");
    XLSX.writeFile(wb, "mau_cau_hoi.xlsx");
  }

  async function importExcel(file: File) {
    setMsg(null);
    setBusy(true);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" });
      if (!rows.length) throw new Error("File không có dòng dữ liệu.");
      if (rows.length > 500) throw new Error("Tối đa 500 câu mỗi lần nhập.");
      const get = (r: Record<string, unknown>, keys: string[]) => {
        for (const k of Object.keys(r)) if (keys.includes(slug(k))) return String(r[k] ?? "").trim();
        return "";
      };
      const out: NewQ[] = [];
      const errors: string[] = [];
      rows.forEach((r, i) => {
        const g = Number(get(r, ["khoi", "lop"]));
        const question = get(r, ["cauhoi", "noidung"]);
        const letters = ["a", "b", "c", "d"].map((l) => get(r, [l]));
        const ans = slug(get(r, ["dapan", "dapandung"])).toUpperCase();
        const ci = LETTERS.indexOf(ans);
        const where = `Dòng ${i + 2}`;
        if (!(g >= 1 && g <= 12)) return errors.push(`${where}: cột Khối chưa đúng.`);
        if (!question) return errors.push(`${where}: thiếu câu hỏi.`);
        if (ci < 0 || !letters[ci]) return errors.push(`${where}: cột Đáp án phải là A, B, C hoặc D và trỏ tới ô có nội dung.`);
        const kept = letters.map((t, k) => ({ t, ok: k === ci })).filter((o) => o.t);
        if (kept.length < 2) return errors.push(`${where}: cần ít nhất 2 đáp án.`);
        out.push({
          grade: g,
          topic: get(r, ["chude"]).slice(0, 200),
          question: question.slice(0, 600),
          options: kept.map((o) => o.t.slice(0, 200)),
          correct_index: kept.findIndex((o) => o.ok),
          explanation: get(r, ["giaithich"]).slice(0, 600),
        });
      });
      if (errors.length) throw new Error(errors.slice(0, 5).join(" ") + (errors.length > 5 ? ` (và ${errors.length - 5} lỗi khác)` : ""));
      await insertRows(out);
      setMsg({ ok: true, text: `Đã nhập ${out.length} câu hỏi.` });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Không nhập được." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Xóa câu hỏi này khỏi ngân hàng? Các bài kiểm tra đã tạo vẫn giữ nguyên câu hỏi.")) return;
    const { error } = await createClient().from("bank_questions").delete().eq("id", id);
    if (error) return setMsg({ ok: false, text: "Không xóa được: " + error.message });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => setShowAdd((v) => !v)}>{showAdd ? "Đóng form" : "+ Thêm một câu"}</button>
          <label className="btn-ghost cursor-pointer">
            Nhập từ Excel
            <input
              type="file"
              accept=".xlsx,.xls"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) importExcel(f);
              }}
            />
          </label>
          <button type="button" className="btn-ghost" onClick={template}>Tải file Excel mẫu</button>
        </div>

        {showAdd && (
          <div className="space-y-3 rounded-2xl border border-brand-200 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="fg">Khối</label>
                <select id="fg" className="input" value={fGrade} onChange={(e) => setFGrade(e.target.value)}>
                  {[6, 7, 8, 9].map((g) => <option key={g} value={g}>Lớp {g}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="ft">Chủ đề</label>
                <input id="ft" className="input" value={fTopic} maxLength={200} onChange={(e) => setFTopic(e.target.value)} />
              </div>
            </div>
            <textarea className="input" rows={2} placeholder="Nội dung câu hỏi" aria-label="Nội dung câu hỏi" value={fQ} maxLength={600} onChange={(e) => setFQ(e.target.value)} />
            {fOpts.map((o, k) => (
              <div key={k} className="flex items-center gap-2">
                <input type="radio" name="fc" checked={fCorrect === k} onChange={() => setFCorrect(k)} aria-label={`Chọn ${LETTERS[k]} là đáp án đúng`} className="h-5 w-5" />
                <span className="w-5 font-bold">{LETTERS[k]}.</span>
                <input className="input !py-2" value={o} maxLength={200} aria-label={`Đáp án ${LETTERS[k]}`} placeholder={k < 2 ? "Đáp án" : "Đáp án (có thể bỏ trống)"} onChange={(e) => setFOpts((l) => l.map((x, n) => (n === k ? e.target.value : x)))} />
              </div>
            ))}
            <input className="input" placeholder="Giải thích ngắn (không bắt buộc)" aria-label="Giải thích" value={fExp} maxLength={600} onChange={(e) => setFExp(e.target.value)} />
            <button type="button" className="btn-primary" onClick={addOne} disabled={busy}>Lưu câu hỏi</button>
          </div>
        )}

        <div role="status" aria-live="polite">
          {msg && <p className={`rounded-lg p-2.5 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        </div>
      </section>

      <section className="panel space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input className="input !w-full sm:!w-72" placeholder="Tìm câu hỏi…" aria-label="Tìm câu hỏi" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="flex gap-2" role="group" aria-label="Lọc theo khối">
            {(["all", ...grades] as ("all" | number)[]).map((g) => (
              <button key={String(g)} type="button" aria-pressed={grade === g} onClick={() => setGrade(g)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${grade === g ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700"}`}>
                {g === "all" ? "Tất cả" : `Lớp ${g}`}
              </button>
            ))}
          </div>
          <span className="text-sm text-slate-600">{shown.length}/{items.length} câu</span>
        </div>

        {shown.length === 0 ? (
          <p className="text-slate-600">Chưa có câu hỏi nào khớp.</p>
        ) : (
          <ul className="space-y-3">
            {shown.slice(0, 200).map((i) => (
              <li key={i.id} className="rounded-xl border border-brand-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-brand-600">Lớp {i.grade}{i.topic && ` · ${i.topic}`}</p>
                    <p className="mt-1 font-semibold">{i.question}</p>
                    <ul className="mt-1 text-sm text-slate-700">
                      {i.options.map((o, k) => (
                        <li key={k} className={k === i.correct_index ? "font-bold text-green-700" : ""}>{LETTERS[k]}. {o}{k === i.correct_index && " ✓"}</li>
                      ))}
                    </ul>
                  </div>
                  <button type="button" onClick={() => remove(i.id)} className="shrink-0 text-sm text-red-700 underline">Xóa</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {shown.length > 200 && <p className="text-sm text-slate-500">Đang hiện 200 câu đầu. Hãy dùng ô tìm kiếm hoặc lọc khối để thu hẹp.</p>}
      </section>
    </div>
  );
}
