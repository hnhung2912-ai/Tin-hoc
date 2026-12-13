export type FileKind = "word" | "powerpoint" | "excel" | "pdf" | "image" | "video";
export type AssignmentType = FileKind | "link";

export const BUCKET = "submissions";
const MB = 1024 * 1024;

export const KIND_INFO: Record<FileKind, { label: string; exts: string[]; maxMB: number }> = {
  word: { label: "Word", exts: ["docx", "doc"], maxMB: 25 },
  powerpoint: { label: "PowerPoint", exts: ["pptx", "ppt"], maxMB: 25 },
  excel: { label: "Excel", exts: ["xlsx", "xls"], maxMB: 25 },
  pdf: { label: "PDF", exts: ["pdf"], maxMB: 25 },
  image: { label: "Ảnh", exts: ["jpg", "jpeg", "png", "webp"], maxMB: 10 },
  video: { label: "Video", exts: ["mp4", "webm", "mov"], maxMB: 50 },
};

export const ALL_TYPES: AssignmentType[] = ["word", "powerpoint", "excel", "pdf", "image", "video", "link"];
export const TYPE_LABELS: Record<AssignmentType, string> = {
  word: "Word",
  powerpoint: "PowerPoint",
  excel: "Excel",
  pdf: "PDF",
  image: "Ảnh",
  video: "Video",
  link: "Link (YouTube, Drive...)",
};

export function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

export function kindOfExt(ext: string): FileKind | null {
  for (const k of Object.keys(KIND_INFO) as FileKind[]) if (KIND_INFO[k].exts.includes(ext)) return k;
  return null;
}

export function maxBytes(kind: FileKind) {
  return KIND_INFO[kind].maxMB * MB;
}

export function safeName(name: string) {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (base || "file").slice(-80);
}

export function acceptAttr(types: string[]) {
  return (Object.keys(KIND_INFO) as FileKind[])
    .filter((k) => types.includes(k))
    .flatMap((k) => KIND_INFO[k].exts.map((e) => "." + e))
    .join(",");
}

export function fileTypeHint(types: string[]) {
  return (Object.keys(KIND_INFO) as FileKind[])
    .filter((k) => types.includes(k))
    .map((k) => `${KIND_INFO[k].label} (tối đa ${KIND_INFO[k].maxMB} MB)`)
    .join(", ");
}

export function formatSize(bytes: number | null | undefined) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / MB).toFixed(1).replace(".", ",")} MB`;
}
