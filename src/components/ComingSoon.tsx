export default function ComingSoon({ title, step, items }: { title: string; step: string; items: string[] }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{title}</h1>
      <div className="panel mt-6">
        <p className="font-semibold text-brand-700">Mục này sẽ được xây ở {step}.</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
