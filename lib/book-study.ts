import type { Entry } from "./model";

// Older notes keep the original book in parent until the first reassignment.
export function sourceId(x: Entry) {
  return x.kind === "note" ? (x.originBook ?? x.parent) : x.parent;
}

export function bookStudy(all: Entry[], bookId: string) {
  const materials = all.filter(
    (x) =>
      !x.deleted &&
      sourceId(x) === bookId &&
      (x.kind === "note" || x.kind === "highlight"),
  );
  const sources = new Set([bookId, ...materials.map((x) => x.id)]);
  const cards = all.filter(
    (x) => !x.deleted && x.kind === "card" && x.parent && sources.has(x.parent),
  );
  return { materials, cards };
}

export function passage(book: Entry, x: Entry) {
  if (sourceId(x) !== book.id) return "reader/" + book.id;
  if (x.chapter == null && x.offset == null) return "reader/" + book.id;
  return (
    ["reader", book.id, x.chapter ?? 0, x.offset ?? 0].join("/") +
    (book.format === "EPUB" && x.at != null ? "/" + x.id : "")
  );
}

export function materialType(x: Entry) {
  return x.kind === "highlight"
    ? "highlight"
    : x.sub === "quote"
      ? "quote"
      : "note";
}

// Reader selections may have a separate source example and personal commentary.
export function excerpt(x: Entry) {
  return x.at != null
    ? x.example || x.body
    : materialType(x) !== "note"
      ? x.body
      : undefined;
}

export function locationLabel(book: Entry, x: Entry, en: boolean) {
  const part =
    book.format === "PDF"
      ? en
        ? "Page"
        : "Страница"
      : en
        ? "Chapter"
        : "Глава";
  return [
    x.context || (x.chapter != null ? part + " " + (x.chapter + 1) : ""),
    x.offset != null ? Math.round(x.offset * 100) + "%" : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function bookMarkdown(book: Entry, all: Entry[], en: boolean) {
  const { materials } = bookStudy(all, book.id);
  const blocks = materials.map((x) => {
    const quote = excerpt(x);
    return [
      "## " + x.title,
      locationLabel(book, x, en),
      quote?.replace(/^/gm, "> "),
      x.body !== quote && x.body,
    ]
      .filter(Boolean)
      .join("\n\n");
  });
  return (
    ["# " + book.title, book.author, ...blocks].filter(Boolean).join("\n\n") +
    "\n"
  );
}
