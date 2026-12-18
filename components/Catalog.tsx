import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import {
  t,
  ui,
  modal,
  dateText,
  db,
  save,
  toast,
  go,
  safeUrl,
  type Entry,
} from "@/lib/db";
import { Dialog, useSpace } from "./ui";
import { lookup } from "@/lib/references";
export function Attribution({ x }: { x: Partial<Entry> }) {
  return (
    <small>
      {safeUrl(x.url) && (
        <a target="_blank" rel="noreferrer" className="textlink" href={x.url}>
          {x.sub || t("Источник", "Source")}
        </a>
      )}{" "}
      {x.sub === "Wikipedia" && (
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          {" "}
          · CC BY-SA 4.0 ·{" "}
          {t(
            "отрывок, авторы в истории статьи",
            "excerpt, see article history for authors",
          )}
        </a>
      )}{" "}
      {x.at && dateText(x.at, { dateStyle: "medium" })}
    </small>
  );
}
export default function Catalog() {
  const draft = ui((s) => s.seed);
  const book = draft.kind === "book" ? draft : undefined;
  const seed = useSpace(),
    [q, Q] = useState(""),
    [service, U] = useState(book ? "books" : "wiki"),
    [request, R] = useState<string[]>([]),
    [author, A] = useState(false);
  const { data, error, isFetching } = useQuery({
    queryKey: ["catalog", ...request],
    enabled: !!request.length,
    queryFn: ({ signal }) => lookup(request[0], request[1], signal),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return (
    <Dialog title={t("Внешние источники", "External sources")}>
      {book && (
        <button className="secondary" onClick={() => modal("book", book)}>
          {t("Вернуться к книге", "Back to book")}
        </button>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          R([service, q, t("ru", "en")]);
        }}
      >
        <select
          aria-label={t("Источник", "Source")}
          value={service}
          onChange={(e) => {
            U(e.target.value);
            R([]);
          }}
        >
          {!book && <option value="wiki">Wikipedia</option>}
          <option value="books">Open Library</option>
          <option value="isbn">ISBN · Open Library</option>
          {!book && <option value="doi">DOI · Crossref</option>}
        </select>
        <div className="row">
          <input
            type="search"
            aria-label={t("Внешний поиск", "External search")}
            required
            value={q}
            placeholder={
              service === "doi"
                ? "10.1038/nature12373"
                : t("Поисковый запрос", "Search query")
            }
            onChange={(e) => Q(e.target.value)}
          />
          <button className="primary" disabled={isFetching}>
            <Search />
            {t("Найти", "Search")}
          </button>
        </div>
        {service === "wiki" && (
          <label className="row">
            <input
              type="checkbox"
              checked={author}
              onChange={(e) => A(e.target.checked)}
            />
            {t("Сохранить как автора", "Save as author")}
          </label>
        )}
        <small>
          {t(
            "Запрос будет передан выбранному сервису. Не вводите личные данные.",
            "Your query goes to the selected service. Omit private information.",
          )}
        </small>
      </form>
      {isFetching ? (
        "…"
      ) : error ? (
        <p role="alert">
          {t(
            "Сервис недоступен. Добавьте запись вручную.",
            "Service unavailable. Add the entry manually.",
          )}{" "}
          {error.message}
        </p>
      ) : data?.length === 0 ? (
        <p>{t("Ничего не найдено", "No results")}</p>
      ) : (
        data?.map((x) => (
          <section className="stack" key={x.url}>
            <hr />
            <h3>{x.title}</h3>
            <div>
              {x.author} {x.year}
              <p>{x.body}</p>
            </div>
            <Attribution x={x} />
            <button
              className="secondary"
              onClick={() => {
                if (book) {
                  modal("book", {
                    ...book,
                    title: x.title || book.title,
                    author: x.author || book.author,
                    year: x.year || book.year,
                    isbn: x.isbn || book.isbn,
                    url: book.url || x.url,
                  });
                  return;
                }
                if (
                  x.kind === "source" &&
                  seed.all.some(
                    (v) => v.id === seed.id && v.kind === "research",
                  )
                )
                  modal("source", { ...x, parent: seed.id });
                else
                  modal(service === "wiki" && author ? "author" : "concept", {
                    ...x,
                    kind: service === "wiki" && author ? "author" : "concept",
                  });
              }}
            >
              <Plus />
              {book
                ? t("Перенести в карточку", "Fill book details")
                : t("Сохранить запись", "Save entry")}
            </button>
          </section>
        ))
      )}
    </Dialog>
  );
}
