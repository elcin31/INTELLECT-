import { sourceId } from "./book-study";
import type { Entry } from "./model";

export function dueNow(card: Entry, now: number) {
  return (
    card.kind === "card" && !card.deleted && (!card.due || card.due <= now)
  );
}

// Same direct and one-hop relationships as the book's study list.
export function reviewSummary(rows: Entry[], now: number) {
  const byId = new Map(rows.filter((x) => !x.deleted).map((x) => [x.id, x]));
  const books = new Map<Entry, number>();
  let total = 0,
    due = 0;
  for (const x of byId.values()) {
    if (x.kind !== "card") continue;
    total++;
    if (!dueNow(x, now)) continue;
    due++;
    const parent = byId.get(x.parent || "");
    const book =
      parent && (parent.kind === "note" || parent.kind === "highlight")
        ? byId.get(sourceId(parent) || "")
        : parent;
    if (book?.kind === "book") books.set(book, (books.get(book) || 0) + 1);
  }
  return { total, due, books: Array.from(books) };
}
