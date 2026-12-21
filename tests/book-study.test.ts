import { expect, it } from "vitest";
import { bookMarkdown, bookStudy, passage } from "../lib/book-study";
import type { Entry } from "../lib/model";

it("scopes export and reviews by source IDs, not matching names, tags or text links", () => {
  const book: Entry = {
    kind: "book",
    id: "a",
    title: "Море",
    created: 1,
    updated: 1,
    rev: 1,
    format: "EPUB",
  };
  const note: Entry = {
    ...book,
    kind: "note",
    id: "n",
    parent: "a",
    title: "Туман",
    body: "Комментарий",
    example: "Первая\nВторая",
    chapter: 1,
    offset: 0,
    at: 0,
  };
  const mark: Entry = {
    ...note,
    id: "h",
    kind: "highlight",
    body: "Отрывок",
    example: undefined,
  };
  const card: Entry = { ...book, kind: "card", id: "c", parent: "a" };
  const all: Entry[] = [
    book,
    { ...book, id: "b" },
    note,
    mark,
    card,
    { ...card, id: "nc", parent: "n" },
    { ...card, id: "hc", parent: "h" },
    { ...note, id: "other", parent: "b", body: "Чужая", links: ["a"] },
    { ...card, id: "oc", parent: "other" },
    { ...note, id: "gone", deleted: true, body: "Удалена" },
    { ...card, id: "gc", parent: "gone" },
  ];
  expect(bookStudy(all, "a").cards.map((x) => x.id)).toEqual(["c", "nc", "hc"]);
  const md = bookMarkdown(book, all, false);
  for (const text of [
    "Глава 2 · 0%",
    "> Первая\n> Вторая",
    "Комментарий",
    "> Отрывок",
  ])
    expect(md).toContain(text);
  expect(md).not.toMatch(/Чужая|Удалена/);
  expect(passage(book, note)).toBe("reader/a/1/0/n");
  expect(passage({ ...book, format: "PDF" }, note)).toBe("reader/a/1/0");
});
