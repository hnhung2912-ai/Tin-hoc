import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import ImportPanel from "./ImportPanel";
import ResetPasswordButton from "./ResetPasswordButton";

export default async function ClassesPage() {
  await requireTeacher();
  const supabase = await createClient();
  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, student_code, classes(name)")
    .eq("role", "student")
    .order("full_name")
    .limit(1000);

  const rows = ((students ?? []) as unknown as { id: string; full_name: string; student_code: string; classes: { name: string } | null }[])
    .sort((a, b) => (a.classes?.name ?? "").localeCompare(b.classes?.name ?? "", "vi") || a.full_name.localeCompare(b.full_name, "vi"));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">Lớp học và học sinh</h1>

      <ImportPanel />

      <section className="panel">
        <h2 className="text-lg font-bold">Danh sách học sinh ({rows.length})</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-slate-600">Chưa có học sinh nào. Hãy tải file Excel danh sách lớp ở phía trên.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="border-b border-brand-100 text-slate-500">
                <tr><th className="py-2 pr-3">Lớp</th><th className="py-2 pr-3">Mã HS</th><th className="py-2 pr-3">Họ và tên</th><th className="py-2" /></tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="border-b border-brand-50">
                    <td className="py-2 pr-3">{s.classes?.name ?? "—"}</td>
                    <td className="py-2 pr-3 font-mono">{s.student_code}</td>
                    <td className="py-2 pr-3">{s.full_name}</td>
                    <td className="py-2 text-right"><ResetPasswordButton id={s.id} name={s.full_name} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
