export type ReviewItem = { id: string; question: string; options: string[]; correct_index: number; chosen: number | null; explanation: string };

const L = ["A", "B", "C", "D"];

export default function ReviewList({ items }: { items: ReviewItem[] }) {
  return (
    <ol className="space-y-4">
      {items.map((q, n) => {
        const ok = q.chosen === q.correct_index;
        return (
          <li key={q.id} className="rounded-2xl border border-brand-100 bg-white p-4">
            <p className="font-bold">
              Câu {n + 1}. {q.question}{" "}
              <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-bold ${ok ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                {q.chosen === null ? "Chưa trả lời" : ok ? "Đúng" : "Sai"}
              </span>
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {q.options.map((o, k) => (
                <li
                  key={k}
                  className={`rounded-lg px-2 py-1 ${k === q.correct_index ? "bg-green-50 font-semibold text-green-800" : k === q.chosen ? "bg-red-50 text-red-800" : "text-slate-700"}`}
                >
                  {L[k]}. {o}
                  {k === q.correct_index && " ✓ (đáp án đúng)"}
                  {k === q.chosen && k !== q.correct_index && " ✗ (em chọn)"}
                </li>
              ))}
            </ul>
            {q.explanation && <p className="mt-2 rounded-lg bg-brand-50 p-2 text-sm text-slate-700">{q.explanation}</p>}
          </li>
        );
      })}
    </ol>
  );
}
