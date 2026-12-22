export const kinds = [
  "book",
  "note",
  "concept",
  "research",
  "edge",
  "character",
  "word",
  "journal",
  "program",
  "lesson",
  "card",
  "review",
  "bookmark",
  "highlight",
  "session",
  "settings",
  "source",
  "collection",
  "event",
  "author",
] as const;
export type Kind = (typeof kinds)[number];
export type Entry = {
  id: string;
  kind: Kind;
  title: string;
  created: number;
  updated: number;
  rev: number;
  dirty?: boolean;
  deleted?: boolean;
  body?: string;
  tags?: string;
  parent?: string;
  originBook?: string;
  target?: string;
  sub?: string;
  date?: string;
  url?: string;
  author?: string;
  year?: string;
  language?: string;
  genre?: string;
  isbn?: string;
  publisher?: string;
  cover?: string;
  format?: string;
  hash?: string;
  pages?: number;
  favorite?: boolean;
  archived?: boolean;
  collection?: string;
  status?: string;
  rating?: number;
  started?: string;
  ended?: string;
  cfi?: string;
  chapter?: number;
  offset?: number;
  progress?: number;
  at?: number;
  color?: string;
  seconds?: number;
  history?: string[];
  files?: string[];
  links?: string[];
  due?: number;
  srs?: string;
  done?: boolean;
  score?: number;
  module?: string;
  task?: string;
  answer?: string;
  question?: string;
  hypothesis?: string;
  plan?: string;
  argument?: string;
  counter?: string;
  draft?: string;
  conclusion?: string;
  pronunciation?: string;
  example?: string;
  context?: string;
  goal?: number;
  theme?: string;
  lang?: string;
  interest?: string;
  settings?: string;
  spoilers?: boolean;
};
export type Draft = Partial<Entry> & Pick<Entry, "kind" | "title">;
export const day = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const percent = (value: number, total: number) =>
  total > 0 && Number.isFinite(value / total)
    ? Math.min(100, Math.max(0, Math.round((value * 100) / total)))
    : 0;
export const norm = (s: string) =>
  s.toLowerCase().replaceAll("ё", "е").normalize("NFC");
export const searchable = (x: Entry) =>
  norm(
    [
      x.title,
      x.body,
      x.author,
      x.tags,
      x.genre,
      x.question,
      x.plan,
      x.hypothesis,
      x.draft,
      x.conclusion,
      x.answer,
      x.module,
      x.context,
      x.isbn,
      x.collection,
      x.sub,
      x.argument,
      x.counter,
      x.task,
      x.example,
      x.publisher,
    ].join(" "),
  );
export function csv(rows: unknown[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((v) => {
            const s = String(v ?? "");
            return (
              '"' +
              (/^[\s]*[=@+-]/.test(s) ? "'" : "") +
              s.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n")
  );
}
export function safeUrl(url?: string) {
  try {
    const u = new URL(url || "");
    return ["https:", "http:"].includes(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}
export const minutes = (rows: Entry[], d = day()) =>
  Math.floor(
    rows
      .filter(
        (x) => x.kind === "session" && x.date === d && x.sub !== "learning",
      )
      .reduce((n, x) => n + (x.seconds || 0), 0) / 60,
  );
