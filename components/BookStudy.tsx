import { useState } from "react";
import {
  download,
  en,
  go,
  modal,
  norm,
  searchable,
  t,
  type Entry,
} from "@/lib/db";
import {
  bookStudy,
  bookMarkdown,
  excerpt,
  locationLabel,
  materialType,
  passage,
} from "@/lib/book-study";
import { MoreList, useSpace } from "./ui";

export function BookStudy({ book }: { book: Entry }) {
  const { all } = useSpace();
  const { materials, cards } = bookStudy(all, book.id);
  const [type, filter] = useState("");
  const [q, query] = useState("");
  const types = {
    note: t("Заметки", "Notes"),
    quote: t("Цитаты", "Quotes"),
    highlight: t("Выделения", "Highlights"),
  };
  const visible = materials.filter(
    (x) =>
      (!type || materialType(x) === type) &&
      searchable(x).includes(norm(q.trim())),
  );
  const review = "memory/book/" + book.id;
  return (
    <section className="stack book-study">
      <div>
        <h2>{book.title}</h2>
        <small>
          {[
            book.author,
            book.format,
            locationLabel(book, { ...book, offset: undefined }, en()),
            (book.progress ?? 0) + "%",
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
        <progress
          aria-label={t("Прогресс чтения", "Reading progress")}
          value={book.progress ?? 0}
          max={100}
        />
      </div>
      <button className="primary" onClick={() => go("reader/" + book.id)}>
        {t("Продолжить чтение", "Continue reading")}
      </button>
      {!!cards.length && (
        <div>
          <button className="secondary" onClick={() => go(review)}>
            {t("Повторить по книге", "Review this book")}
          </button>
          <details>
            <summary>
              {t("Карточки", "Cards")} · {cards.length}
            </summary>
            <MoreList
              items={cards}
              step={10}
              render={(x) => (
                <button
                  key={x.id}
                  className="plain line"
                  onClick={() => go(review + "/" + x.id)}
                >
                  {x.title}
                </button>
              )}
            />
          </details>
        </div>
      )}
      {materials.length ? (
        <>
          <div className="between wrap">
            <strong>
              {t("Записи", "Entries")} · {materials.length}
            </strong>
            <button
              className="textlink"
              onClick={() =>
                download(
                  book.title.replace(/[^\p{L}\p{N} _-]/gu, "_").slice(0, 65) +
                    ".md",
                  bookMarkdown(book, all, en()),
                  "text/markdown",
                )
              }
            >
              {t(
                "Все записи книги в Markdown",
                "Export all book entries to Markdown",
              )}
            </button>
          </div>
          <div className="row filters wrap">
            <input
              type="search"
              aria-label={t("Поиск по записям книги", "Search book entries")}
              placeholder={t("Текст или тег", "Text or tag")}
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            <select
              aria-label={t("Тип записи", "Entry type")}
              value={type}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">{t("Все записи", "All entries")}</option>
              {Object.entries(types).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {!visible.length && (
            <p role="status">{t("Нет совпадений", "No matches")}</p>
          )}
          <div>
            <MoreList
              items={visible}
              step={8}
              render={(x) => {
                const quote = excerpt(x);
                return (
                  <article className="line" key={x.id}>
                    <small>
                      {[types[materialType(x)], locationLabel(book, x, en())]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    {x.kind === "note" && (
                      <h3>
                        <button
                          className="plain"
                          onClick={() => go("notes/" + x.id)}
                        >
                          {x.title}
                        </button>
                      </h3>
                    )}
                    {quote && <blockquote>{quote}</blockquote>}
                    {x.body !== quote && (
                      <p className="whitespace-pre-line">{x.body}</p>
                    )}
                    <div className="row wrap">
                      {x.chapter != null && (
                        <button
                          className="textlink"
                          onClick={() => go(passage(book, x))}
                        >
                          {t("К месту в книге", "Back to passage")}
                        </button>
                      )}
                      <button
                        className="textlink"
                        onClick={() =>
                          modal("card", {
                            parent: x.id,
                            title: x.title,
                            body: x.body || quote,
                          })
                        }
                      >
                        {t("Создать карточку", "Create card")}
                      </button>
                    </div>
                  </article>
                );
              }}
            />
          </div>
        </>
      ) : (
        <small>
          {t(
            "Здесь появятся заметки, цитаты и выделения из этой книги.",
            "Notes, quotes and highlights from this book will appear here.",
          )}
        </small>
      )}
    </section>
  );
}
