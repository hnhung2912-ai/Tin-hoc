"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { norm, shuffle } from "@/lib/text";

export type PickItem = { id: string; grade: number; topic: string; question: string };

const toLocal = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function ExamForm({ classes, bank }: { classes: { id: string; name: string }[]; bank: PickItem[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [classIds, setClassIds] = useState<string[]>([]);
  const [duration, setDuration] = useState("15");
  const [openAt, setOpenAt] = useState("");
  const [closeAt, setCloseAt] = useState("");
  const [attempts, setAttempts] = useState("1");
  const [show, setShow] = useState("after_submit");
  const [shuf, setShuf] = useState(true);
  const [picked, setPicked] = useState<string[]>([]);
  const [grade, setGrade] = useState<"all" | number>("all");
  const [q, setQ] = useState("");
  const [rand, setRand] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    setOpenAt(toLocal(now));
    setCloseAt(toLocal(new Date(now.getTime() + 7 * 86400_000)));
  }, []);

  const grades = useMemo(() => Array.from(new Set(bank.map((b) => b.grade))).sort((a, b) => a - b), [bank]);
  const shown = useMemo(() => {
    const nq = norm(q);
    return bank.filter((b) => (grade === "all" || b.grade === grade) && (!nq || norm(`${b.question} ${b.topic}`).includes(nq)));
  }, [bank, grade, q]);
  const sel = new Set(picked);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function submit() {
    setError("");
    if (!title.trim()) return setError("Hãy nhập tên bài kiểm tra.");
    if (!classIds.length) return setError("Hãy chọn ít nhất một lớp.");
    if (!picked.length) return setError("Hãy chọn ít nhất một câu hỏi.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          classIds,
          durationMin: Number(duration),
          openAt: new Date(openAt).toISOString(),
          closeAt: new Date(closeAt).toISOString(),
          maxAttempts: Number(attempts),
          showAnswers: show,
          shuffle: shuf,
          questionIds: picked,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
      router.push("/quan-tri/kiem-tra");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-4">
        <div>
          <label className="label" htmlFor="title">Tên bài kiểm tra</label>
          <input id="title" className="input" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Kiểm tra 15 phút - Chủ đề 1" />
        </div>
        <fieldset>
          <legend className="label">Giao cho lớp</legend>
          {classes.length === 0 ? <p className="text-sm text-slate-600">Chưa có lớp nào.</p> : (
            <div className="flex flex-wrap gap-3">
              {classes.map((c) => (
                <label key={c.id} className="flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2">
                  <input type="checkbox" checked={classIds.includes(c.id)} onChange={() => setClassIds((l) => (l.includes(c.id) ? l.filter((x) => x !== c.id) : [...l, c.id]))} /> {c.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="dur">Thời gian làm bài (phút)</label>
            <input id="dur" className="input" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="open">Mở bài lúc</label>
            <input id="open" type="datetime-local" className="input" value={openAt} onChange={(e) => setOpenAt(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="close">Đóng bài lúc</label>
            <input id="close" type="datetime-local" className="input" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="att">Số lần được làm</label>
            <input id="att" className="input" inputMode="numeric" value={attempts} onChange={(e) => setAttempts(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="show">Cho học sinh xem đáp án</label>
            <select id="show" className="input" value={show} onChange={(e) => setShow(e.target.value)}>
              <option value="after_submit">Ngay sau khi nộp bài</option>
              <option value="after_close">Sau khi đóng bài (tránh lộ đáp án cho bạn chưa làm)</option>
              <option value="never">Không cho xem, chỉ báo điểm</option>
            </select>
          </div>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={shuf} onChange={(e) => setShuf(e.target.checked)} /> Trộn thứ tự câu hỏi và đáp án cho mỗi học sinh
        </label>
      </section>

      <section className="panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Chọn câu hỏi <span className="text-brand-600">({picked.length} câu đã chọn)</span></h2>
          {bank.length === 0 && <a href="/quan-tri/ngan-hang" className="text-sm font-semibold text-brand-600 underline">Thêm câu hỏi vào ngân hàng</a>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input className="input !w-full sm:!w-64" placeholder="Tìm câu hỏi…" aria-label="Tìm câu hỏi" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="flex gap-2" role="group" aria-label="Lọc theo khối">
            {(["all", ...grades] as ("all" | number)[]).map((g) => (
              <button key={String(g)} type="button" aria-pressed={grade === g} onClick={() => setGrade(g)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${grade === g ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-700"}`}>
                {g === "all" ? "Tất cả" : `Lớp ${g}`}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => setPicked((p) => Array.from(new Set([...p, ...shown.map((s) => s.id)])))}>Chọn tất cả đang hiện</button>
          <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => setPicked([])}>Bỏ chọn hết</button>
          <span className="ml-2">Chọn ngẫu nhiên</span>
          <input className="input !w-16 !py-1.5" inputMode="numeric" aria-label="Số câu ngẫu nhiên" value={rand} onChange={(e) => setRand(e.target.value)} />
          <span>câu từ danh sách đang hiện</span>
          <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => setPicked(shuffle(shown.map((s) => s.id)).slice(0, Math.max(1, Number(rand) || 10)))}>Chọn</button>
        </div>
        <ul className="max-h-96 space-y-1.5 overflow-y-auto rounded-xl border border-brand-100 p-2">
          {shown.length === 0 && <li className="p-2 text-slate-600">Không có câu hỏi nào khớp.</li>}
          {shown.map((b) => (
            <li key={b.id}>
              <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-brand-50">
                <input type="checkbox" className="mt-1" checked={sel.has(b.id)} onChange={() => toggle(b.id)} />
                <span><span className="text-xs font-semibold text-brand-600">Lớp {b.grade}{b.topic && ` · ${b.topic}`}</span><br />{b.question}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-primary" onClick={submit} disabled={busy}>{busy ? "Đang tạo…" : "Giao bài kiểm tra"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.push("/quan-tri/kiem-tra")} disabled={busy}>Hủy</button>
      </div>
    </div>
  );
}
