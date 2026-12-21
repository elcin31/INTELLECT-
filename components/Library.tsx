import { BookStudy } from "./BookStudy";
import { FileLocation } from "./Transfer";
import { useState, useRef } from "react";
import {
  Archive,
  Heart,
  LayoutGrid,
  List,
  Plus,
  UploadCloud,
  Ellipsis,
  Search,
} from "lucide-react";
import {
  t,
  go,
  modal,
  ui,
  toast,
  patch,
  day,
  norm,
  searchable,
  safeUrl,
  type Entry,
} from "@/lib/db";
import {
  Header,
  Dialog,
  Delete,
  Icon,
  useSpace,
  MoreList,
  Field,
  Empty,
} from "./ui";
import { classics, statusNames } from "@/lib/books";
import { Tile, Cover } from "./Shelf";
export function Importer() {
  const [log, set] = useState<string[]>([]),
    [busy, wait] = useState(false),
    input = useRef<HTMLInputElement>(null);
  async function load(files: FileList | null) {
    if (!files || busy) return;
    wait(true);
    set([]);
    const { importBook } = await import("@/lib/formats");
    for (const file of Array.from(files)) {
      try {
        const x = await importBook(file);
        set((prev) => [...prev, "✓ " + x.title]);
      } catch (e) {
        set((prev) => [
          ...prev,
          file.name +
            " — " +
            ((e as Error).message || t("Ошибка импорта", "Import failed")),
        ]);
      }
    }
    wait(false);
    if (input.current) input.current.value = "";
  }
  return (
    <Dialog title={t("Добавить книгу", "Add book")}>
      <div
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          load(e.dataTransfer.files);
        }}
      >
        <UploadCloud />
        <strong>{t("Перетащите книги сюда", "Drop books here")}</strong>
        <small>
          EPUB · PDF · TXT · Markdown
          <br />
          {t(
            "До 150 МБ, текст до 16 МБ в UTF-8",
            "Up to 150 MB, UTF-8 text up to 16 MB",
          )}
        </small>
        <button
          className="primary"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {busy
            ? t("Обработка…", "Importing…")
            : t("Выбрать файлы", "Choose files")}
        </button>
        <input
          ref={input}
          hidden
          type="file"
          multiple
          accept=".txt,.pdf,.epub,.md"
          onChange={(e) => load(e.target.files)}
        />
      </div>
      <div role="status">
        {log.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <button className="secondary" onClick={() => go("library")}>
        {t("Открыть библиотеку", "Open library")}
      </button>
    </Dialog>
  );
}
export function BookInfo() {
  const { all } = useSpace(),
    id = ui((s) => s.seed.id),
    book = all.find((x) => x.id === id)!;
  const draft = ui((s) => s.seed);
  const [x, set] = useState({ ...book, ...draft });
  if (!book) return null;
  const labels = {
    title: t("Название", "Title"),
    author: t("Автор", "Author"),
    year: t("Год", "Year"),
    publisher: t("Издательство", "Publisher"),
    genre: t("Жанр", "Genre"),
    language: t("Язык", "Language"),
    isbn: "ISBN",
    tags: t("Теги", "Tags"),
    collection: t("Коллекции через запятую", "Collections, comma separated"),
    started: t("Начато", "Started"),
    ended: t("Завершено", "Finished"),
    body: t("Описание", "Description"),
  };
  return (
    <Dialog title={t("О книге", "Book details")}>
      <BookStudy book={book} />
      <div className="row wrap">
        <button className="textlink" onClick={() => go("atlas/" + book.id)}>
          {t("Персонажи", "Characters")}
        </button>
        <button className="textlink" onClick={() => go("graph/" + book.id)}>
          {t("Карта знаний", "Knowledge map")}
        </button>
        <button className="textlink" onClick={() => go("language")}>
          {t("Словарь", "Vocabulary")}
        </button>
      </div>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const changed = Object.fromEntries(
            Object.entries(x).filter(
              ([k, v]) =>
                v !== book[k as keyof Entry] &&
                ![
                  "created",
                  "updated",
                  "rev",
                  "dirty",
                  "kind",
                  "id",
                  "hash",
                  "format",
                  "deleted",
                ].includes(k),
            ),
          );
          await patch(book.id, changed);
          modal();
        }}
      >
        <div className="between">
          <div>
            {book.format}
            {book.pages && " · " + book.pages + " " + t("стр.", "pages")}
            <FileLocation book={book} />
            {safeUrl(x.url) && (
              <a
                target="_blank"
                rel="noreferrer"
                className="textlink"
                href={x.url}
              >
                {t("Источник", "Source")}
              </a>
            )}
          </div>
          <div className="row">
            <Icon
              title={t("Избранное", "Favorite")}
              active={x.favorite}
              onClick={() => set({ ...x, favorite: !x.favorite })}
            >
              <Heart />
            </Icon>
            <Icon
              title={t("Архив", "Archive")}
              active={x.archived}
              onClick={() => set({ ...x, archived: !x.archived })}
            >
              <Archive />
            </Icon>
            <Delete entry={book} after={() => modal()} />
          </div>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => modal("catalog", x)}
        >
          <Search />
          {t("Уточнить по каталогу", "Look up metadata")}
        </button>
        <div className="columns">
          <label>
            {t("Статус", "Status")}
            <select
              value={x.status}
              onChange={(e) =>
                set({
                  ...x,
                  status: e.target.value,
                  ...(e.target.value === "2"
                    ? { ended: day(), progress: 100 }
                    : {}),
                })
              }
            >
              {statusNames().map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Оценка", "Rating")}
            <select
              value={x.rating || 0}
              onChange={(e) => set({ ...x, rating: +e.target.value })}
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <option key={i} value={i}>
                  {i || "—"}
                </option>
              ))}
            </select>
          </label>
          {Object.entries(labels).map(([k, label]) => (
            <Field
              key={k}
              label={label}
              type={["started", "ended"].includes(k) ? "date" : "text"}
              area={k === "body"}
              value={String(x[k as keyof Entry] ?? "")}
              onChange={(value) => set({ ...x, [k]: value })}
              required={k === "title"}
            />
          ))}
        </div>
        <label>
          {t("Новая обложка", "Change cover")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                const { imageCover } = await import("@/lib/formats");
                set({ ...x, cover: await imageCover(file) });
              }
            }}
          />
        </label>
        <button className="primary">{t("Сохранить", "Save")}</button>
        <button
          type="button"
          className="secondary"
          onClick={() => go("atlas/" + book.id)}
        >
          {t("Персонажи книги", "Characters")}
        </button>
      </form>
    </Dialog>
  );
}
export default function Library() {
  const { all } = useSpace(),
    [q, Q] = useState(""),
    [filter, F] = useState("all"),
    [list, L] = useState(false),
    [sort, S] = useState("updated"),
    [collection, C] = useState("");
  const allBooks = all.filter((x) => x.kind === "book"),
    books = allBooks
      .filter(
        (x) =>
          (filter === "archive" ? x.archived : !x.archived) &&
          (filter === "all" ||
            filter === "archive" ||
            (filter === "fav" ? x.favorite : filter === x.status)) &&
          searchable(x).includes(norm(q)) &&
          (!collection ||
            x.collection
              ?.split(",")
              .map((s) => s.trim())
              .includes(collection)),
      )
      .sort((a, b) =>
        sort === "title"
          ? a.title.localeCompare(b.title)
          : sort === "author"
            ? (a.author || "").localeCompare(b.author || "")
            : sort === "progress"
              ? (b.progress || 0) - (a.progress || 0)
              : b.updated - a.updated,
      );
  return (
    <>
      <Header title={t("Библиотека", "Library")}>
        <button className="secondary" onClick={() => go("explore/books")}>
          <Search />
          {t("Найти книгу", "Find a book")}
        </button>
        <button className="primary" onClick={() => modal("import")}>
          <Plus />
          {t("Добавить книгу", "Add book")}
        </button>
      </Header>
      <div className="localnotice">
        {t(
          "Файлы книг остаются в этом браузере. Перед очисткой данных сохраните копию.",
          "Book files stay in this browser. Back up before clearing data.",
        )}{" "}
        <button
          className="textlink"
          onClick={() =>
            import("@/lib/portability")
              .then((m) => m.backup())
              .catch(() =>
                toast(t("Не удалось создать копию", "Backup failed")),
              )
          }
        >
          {t("Скачать резервную копию", "Download backup")}
        </button>{" "}
        ·{" "}
        <a className="textlink" href="#profile">
          {t("Восстановить", "Restore")}
        </a>
      </div>
      {all.some(
        (a) => a.collection === "catalog" && a.target?.startsWith("ext:"),
      ) && (
        <details>
          <summary>
            {t("Каталожные записи без файла", "Catalog entries without files")}
          </summary>
          {all
            .filter(
              (a) => a.collection === "catalog" && a.target?.startsWith("ext:"),
            )
            .map((a) => (
              <a key={a.id} href={"#notes/" + a.id} className="line">
                {a.title}
              </a>
            ))}
        </details>
      )}
      <div className="row wrap filters">
        <input
          type="search"
          aria-label={t("Поиск книг", "Search books")}
          value={q}
          placeholder={t("Название, автор или тег", "Title, author or tag")}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label={t("Полка", "Shelf")}
          value={filter}
          onChange={(e) => F(e.target.value)}
        >
          <option value="all">{t("Все книги", "All books")}</option>
          {statusNames().map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
          <option value="fav">{t("Избранное", "Favorites")}</option>
          <option value="archive">{t("Архив", "Archive")}</option>
        </select>
        <select
          aria-label={t("Коллекции", "Collections")}
          value={collection}
          onChange={(e) => C(e.target.value)}
        >
          <option value="">{t("Коллекции", "Collections")}</option>
          {Array.from(
            new Set(
              allBooks.flatMap(
                (b) =>
                  b.collection
                    ?.split(",")
                    .map((s) => s.trim())
                    .filter(Boolean) || [],
              ),
            ),
          ).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label={t("Сортировка", "Sort")}
          value={sort}
          onChange={(e) => S(e.target.value)}
        >
          <option value="updated">{t("Недавние", "Recent")}</option>
          <option value="title">{t("По названию", "Title")}</option>
          <option value="author">{t("По автору", "Author")}</option>
          <option value="progress">{t("По прогрессу", "Progress")}</option>
        </select>
        <Icon title={t("Вид", "View")} onClick={() => L(!list)}>
          {list ? <LayoutGrid /> : <List />}
        </Icon>
      </div>
      {books.length ? (
        <div className={list ? "" : "bookgrid"}>
          <MoreList
            items={books}
            render={(b) =>
              list ? (
                <div key={b.id} className="line">
                  <Cover book={b} />
                  <button
                    className="plain grow"
                    onClick={() => go("reader/" + b.id)}
                  >
                    {b.title}
                    <small>{b.author}</small>
                  </button>
                  {b.progress}%
                  <Icon
                    title={t("О книге", "Book details")}
                    onClick={() => modal("book", b)}
                  >
                    <Ellipsis />
                  </Icon>
                </div>
              ) : (
                <Tile key={b.id} book={b} />
              )
            }
          />
        </div>
      ) : (
        <Empty>
          {allBooks.length
            ? t(
                "На этой полке нет подходящих книг.",
                "No books match your filters.",
              )
            : t(
                "Здесь будут ваши книги. Импортируйте файл или откройте книгу из подборки.",
                "Import a file or open a book from the shelf below.",
              )}
        </Empty>
      )}
      <section className="dashsection">
        <h2>{t("Открытая библиотека", "Open library")}</h2>
        <div className="bookgrid">
          {classics.map((b, i) => (
            <Tile key={i} book={b} index={i} />
          ))}
        </div>
        <p className="muted">
          {t(
            "Тексты из Викитеки · общественное достояние. Сведения об источнике доступны в карточке книги.",
            "Public domain texts from Wikisource. See book details for the source.",
          )}
        </p>
      </section>
    </>
  );
}
