import { db, go, fresh, t, toast, type Entry } from "./db";
export const classics = [
  ["Белые ночи", "Фёдор Достоевский", "1848"],
  ["Ася", "Иван Тургенев", "1858"],
  ["Пиковая дама", "Александр Пушкин", "1834"],
  ["Дама с собачкой", "Антон Чехов", "1899"],
  ["Смерть Ивана Ильича", "Лев Толстой", "1886"],
].map(([title, author, year], i) => ({
  title,
  author,
  year,
  cover: "/classic" + i + ".webp",
  url:
    "https://ru.wikisource.org/wiki/" +
    encodeURIComponent(
      title.replaceAll(" ", "_") + "_(" + author.split(" ")[1] + ")",
    ),
  language: "Русский",
  genre: "Классика",
}));
export const statusNames = () => [
  t("Хочу прочитать", "To read"),
  t("Читаю", "Reading"),
  t("Прочитано", "Finished"),
  t("Отложено", "On hold"),
  t("Перечитываю", "Rereading"),
  t("Не дочитано", "Abandoned"),
];
export async function readClassic(i: number) {
  try {
    const meta = classics[i],
      old = await db.items
        .filter((x) => x.url === meta.url && x.kind === "book" && !x.deleted)
        .first();
    if (old) return go("reader/" + old.id);
    const res = await fetch("/classic" + i + ".txt");
    if (!res.ok) throw Error();
    const { importBook } = await import("./formats");
    const book = await importBook(
      new File([await res.blob()], meta.title + ".txt", { type: "text/plain" }),
      meta,
    );
    go("reader/" + book.id);
  } catch (e) {
    console.error(e);
    toast(
      t(
        "Не удалось открыть текст. Проверьте соединение и библиотеку.",
        "Could not open text. Check connection and library.",
      ),
    );
  }
}
export function coverUrl(url?: string) {
  return url &&
    /^(\/classic[0-4]\.webp$|data:image\/(jpeg|webp|png);base64,)/.test(url)
    ? url
    : "";
}
export function splitText(raw: string) {
  const parts = raw
    .trim()
    .split(/^(?=(?:#{1,3} |(?:Глава|Chapter) [^\n]{1,70}$))/gim);
  return parts.flatMap((part) => {
    const [first, ...rest] = part.trim().split("\n"),
      header = /^(#|Глава |Chapter )/i.test(first) && !!rest.length,
      text = header ? rest.join("\n").trim() : part.trim();
    const blocks = [];
    let from = 0;
    while (from < text.length) {
      let end = from + 25000;
      if (end < text.length) {
        const p = text.lastIndexOf("\n", end);
        if (p > from + 14000) end = p + 1;
      }
      blocks.push({
        title:
          (header
            ? first.replace(/^#+ /, "")
            : text.slice(0, 44).split("\n")[0]) +
          (from ? " · " + (blocks.length + 1) : ""),
        text: text.slice(from, end),
      });
      from = end;
    }
    return blocks;
  });
}
