import { sourceId } from "./book-study";
import { type Entry, norm } from "./model";
import { t } from "./db";
export const names = () => ({
  note: t("Заметка", "Note"),
  concept: t("Концепция", "Concept"),
  book: t("Книга", "Book"),
  author: t("Автор", "Author"),
  card: t("Карточка", "Card"),
  word: t("Слово", "Word"),
  research: t("Исследование", "Research"),
  program: t("Программа", "Program"),
  lesson: t("Урок", "Lesson"),
  journal: t("Дневник", "Journal"),
  source: t("Источник", "Source"),
  edge: t("Связь", "Connection"),
  character: t("Персонаж", "Character"),
  event: t("Событие", "Event"),
  highlight: t("Выделение", "Highlight"),
  bookmark: t("Закладка", "Bookmark"),
  session: t("Сеанс", "Session"),
  review: t("Повторение", "Review"),
  settings: t("Настройки", "Settings"),
  collection: t("Коллекция", "Collection"),
});
export const types = () => ({
  note: t("Заметка", "Note"),
  quote: t("Цитата", "Quote"),
  outline: t("Конспект", "Summary"),
  idea: t("Идея", "Idea"),
  question: t("Вопрос", "Question"),
  argument: t("Аргумент", "Argument"),
  observation: t("Наблюдение", "Observation"),
  research: t("Исследовательская запись", "Research note"),
});
export const disciplines = () =>
  t(
    "Литература,Философия,История,Экономика,Финансы,Психология,Политология,Социология,Наука,Искусство,Технологии,Английский язык,Научное мышление",
    "Literature,Philosophy,History,Economics,Finance,Psychology,Political science,Sociology,Science,Art,Technology,English,Scientific thinking",
  ).split(",");
export function visible(rows: Entry[]) {
  const books = new Map(
    rows.filter((x) => x.kind === "book").map((b) => [b.id, b]),
  );
  return rows.filter((x) => {
    if (x.kind !== "character" && x.kind !== "event") return true;
    const b = books.get(x.parent || "");
    return b && (b.spoilers || (x.chapter || 0) <= (b.chapter || 0));
  });
}
export function network(rows: Entry[]) {
  const nodes = visible(rows).filter(
    (x) =>
      ![
        "settings",
        "session",
        "edge",
        "review",
        "bookmark",
        "journal",
        "collection",
      ].includes(x.kind),
  );
  const byName = new Map<string, Entry[]>(),
    map = new Map(nodes.map((n) => [n.id, n]));
  for (const x of nodes) {
    const k = norm(x.title);
    if (!byName.has(k)) byName.set(k, []);
    byName.get(k)!.push(x);
  }
  const authors = new Map(
    nodes.filter((n) => n.kind === "author").map((x) => [norm(x.title), x]),
  );
  const edges: Entry[] = [];
  const add = (a: Entry, b: string | undefined, label: string) => {
    if (b && map.has(b) && a.id !== b)
      edges.push({
        id: "auto" + edges.length,
        kind: "edge",
        title: label,
        parent: a.id,
        target: b,
        created: 0,
        updated: 0,
        rev: 0,
      });
  };
  for (const n of nodes) {
    if (n.originBook && n.originBook !== n.parent)
      add(n, n.originBook, t("Цитирует", "Quotes"));
    add(n, n.parent, t("Относится к", "Part of"));
    for (const id of n.links || []) add(n, id, t("Связан с", "Linked to"));
    for (const m of (n.body || "").matchAll(/\[\[([^\]]+)\]\]/g)) {
      const hits = byName.get(norm(m[1]));
      if (hits?.length === 1) add(n, hits[0].id, t("Упоминает", "Mentions"));
    }
    if (n.kind === "book" && n.author) {
      const key = "author:" + norm(n.author);
      const author = authors.get(norm(n.author)) || {
        ...n,
        kind: "author" as const,
        id: key,
        title: n.author,
        body: "",
      };
      map.set(author.id, author);
      add(author, n.id, t("Написал", "Wrote"));
    }
  }
  return {
    nodes: Array.from(map.values()),
    edges: edges.concat(
      rows.filter(
        (e) =>
          e.kind === "edge" &&
          map.has(e.parent || "") &&
          map.has(e.target || ""),
      ),
    ),
    map,
  };
}
export function markdown(x: Entry, rows: Entry[]) {
  const book = rows.find((v) => v.id === sourceId(x));
  return [
    "# " + x.title,
    x.kind === "note" &&
      x.example &&
      x.example !== x.body &&
      x.example.replace(/^/gm, "> "),
    x.body,
    x.tags
      ?.split(",")
      .map((s) => "#" + s.trim().replaceAll(" ", "_"))
      .join(" "),
    book && "[[" + book.title + "]] " + (x.context || ""),
    x.author,
    x.url,
  ]
    .filter(Boolean)
    .join("\n\n");
}
