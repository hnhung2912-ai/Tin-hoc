import type { ReactNode } from "react";

/** Định dạng đơn giản, an toàn (không chạy HTML): ## tiêu đề, ### tiêu đề nhỏ, - gạch đầu dòng, 1. đánh số, **in đậm**, `mã` */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2)
      return (
        <code key={i} className="rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[0.92em] text-brand-700">
          {part.slice(1, -1)}
        </code>
      );
    return part;
  });
}

export default function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      out.push(<h4 key={key++} className="mt-5 text-lg font-bold text-brand-700">{inline(line.slice(4))}</h4>);
      i++;
    } else if (line.startsWith("## ")) {
      out.push(<h3 key={key++} className="mt-7 text-xl font-extrabold text-brand-900">{inline(line.slice(3))}</h3>);
      i++;
    } else if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2));
      out.push(
        <ul key={key++} className="mt-3 list-disc space-y-1.5 pl-6">
          {items.map((t, n) => <li key={n}>{inline(t)}</li>)}
        </ul>
      );
    } else if (/^\d+[.)] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)] /.test(lines[i])) items.push(lines[i++].replace(/^\d+[.)] /, ""));
      out.push(
        <ol key={key++} className="mt-3 list-decimal space-y-1.5 pl-6">
          {items.map((t, n) => <li key={n}>{inline(t)}</li>)}
        </ol>
      );
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{2,3} |[-*] |\d+[.)] )/.test(lines[i])) para.push(lines[i++]);
      out.push(<p key={key++} className="mt-3 leading-relaxed">{inline(para.join(" "))}</p>);
    }
  }
  return <div>{out}</div>;
}
