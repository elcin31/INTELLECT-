import { bookStudy } from "@/lib/book-study";
import { useEffect, useState } from "react";
import { PenLine, Layers } from "lucide-react";
import {
  db,
  ui,
  t,
  day,
  fresh,
  modal,
  norm,
  searchable,
  openItem,
  dateText,
  go,
  type Entry,
} from "@/lib/db";
import { useSpace, Header, Panel, Icon, Row, MoreList, Empty } from "./ui";
import { schedule } from "@/lib/schedule";
export default function Memory() {
  const { all, id } = useSpace(),
    route = ui((s) => s.route),
    language = route.startsWith("language"),
    scoped = route.startsWith("memory/book/"),
    [, , bookId, cardId] = route.split("/"),
    book = scoped
      ? all.find((x) => x.kind === "book" && x.id === bookId)
      : undefined,
    review = scoped ? "memory/book/" + bookId : "memory";
  const [q, Q] = useState(""),
    [deck, D] = useState(""),
    [flip, F] = useState(""),
    [now, N] = useState(Date.now),
    [busy, B] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => N(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const kind = language ? "word" : "card",
    key = language ? "language" : "collection",
    rows = scoped
      ? book
        ? bookStudy(all, book.id).cards
        : []
      : all.filter((x) => x.kind === kind);
  const items = rows.filter(
      (x) => (!deck || x[key] === deck) && searchable(x).includes(norm(q)),
    ),
    due = items
      .filter((x) => !x.due || x.due <= now)
      .sort((a, b) => (a.due || 0) - (b.due || 0));
  const x =
      items.find((n) => n.id === (scoped ? cardId : id)) ||
      (language ? items[0] : due[0]),
    history = all.filter(
      (n) => n.kind === "review" && items.some((c) => c.id === n.parent),
    );
  const labels = [
    t("Не помню", "Again"),
    t("Трудно", "Hard"),
    t("Хорошо", "Good"),
    t("Легко", "Easy"),
  ];
  async function answer(x: Entry, i: number) {
    if (busy) return;
    B(true);
    try {
      const { due, srs, log } = schedule(x.srs, i as 1 | 2 | 3 | 4);
      await db.transaction("rw", db.items, async () => {
        const current = await db.items.get(x.id);
        if (!current || current.updated !== x.updated) return;
        await db.items.bulkPut([
          fresh({ ...x, due, srs }),
          fresh({
            kind: "review",
            parent: x.id,
            title: x.title,
            score: i,
            date: day(),
            body: log,
            due,
          }),
        ]);
      });
      F("");
      N(Date.now());
      go(review);
    } finally {
      B(false);
    }
  }
  return (
    <>
      <Header
        title={
          language ? t("Словарь", "Vocabulary") : t("Повторение", "Review")
        }
        add={() =>
          modal(
            kind,
            language
              ? { language: t("Английский", "English") }
              : { collection: deck, parent: book?.id },
          )
        }
      />
      {scoped && (
        <div className="between wrap">
          {book && (
            <button className="textlink" onClick={() => modal("book", book)}>
              {book.title}
            </button>
          )}
          <a className="textlink" href="#memory">
            {t("Все карточки", "All cards")}
          </a>
        </div>
      )}
      {language && (
        <a className="textlink" href="#explore/language">
          {t("Словарные источники", "Dictionary sources")} →
        </a>
      )}{" "}
      <div className="row filters wrap">
        <input
          type="search"
          aria-label={t("Найти запись", "Search entries")}
          placeholder={t("Текст или тег", "Text or tag")}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label={language ? t("Язык", "Language") : t("Колода", "Deck")}
          value={deck}
          onChange={(e) => D(e.target.value)}
        >
          <option value="">
            {language
              ? t("Все языки", "All languages")
              : t("Все колоды", "All decks")}
          </option>
          {Array.from(new Set(rows.map((n) => n[key]).filter(Boolean))).map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
      </div>
      <div className="columns">
        <Panel
          title={
            language
              ? t("Словарная запись", "Dictionary entry")
              : t("На сегодня", "Due now")
          }
          action={!language && <small>{due.length}</small>}
        >
          {x ? (
            <div className="stack">
              <div className="between">
                <small>
                  {x[key]} {x.pronunciation}
                </small>
                <Icon
                  title={t("Изменить", "Edit")}
                  onClick={() => modal(kind, x)}
                >
                  <PenLine />
                </Icon>
              </div>
              <h2>{x.title}</h2>
              {language || flip === x.id ? (
                <>
                  <hr />
                  <p className="whitespace-pre-line">{x.body}</p>
                  <p>{x.context}</p>
                  <p>{x.example}</p>
                  {language ? (
                    <button
                      className="secondary"
                      onClick={() =>
                        modal("card", {
                          parent: x.id,
                          title: x.title,
                          body: x.body,
                          collection: x.language,
                        })
                      }
                    >
                      <Layers />
                      {t("Создать карточку", "Create card")}
                    </button>
                  ) : (
                    <div className="row wrap">
                      {labels.map((l, i) => (
                        <button
                          disabled={busy}
                          className={i === 2 ? "primary" : "secondary"}
                          key={l}
                          onClick={() => answer(x, i + 1)}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <button className="primary" onClick={() => F(x.id)}>
                  {t("Показать ответ", "Show answer")}
                </button>
              )}
              {x.due && (
                <small>
                  {t("Следующий показ", "Next due")} ·{" "}
                  {dateText(x.due, { dateStyle: "medium", timeStyle: "short" })}
                </small>
              )}
            </div>
          ) : (
            <Empty
              action={
                <button
                  className="secondary"
                  onClick={() => modal(kind, book ? { parent: book.id } : {})}
                >
                  {language
                    ? t("Добавить слово", "Add word")
                    : t("Добавить карточку", "Add card")}
                </button>
              }
            >
              {language
                ? t(
                    "Запишите перевод и пример из книги.",
                    "Record a translation and an example.",
                  )
                : t("Сейчас повторений нет.", "No reviews due.")}
            </Empty>
          )}
        </Panel>
        <section className="stack">
          <h2>
            {language ? t("Слова", "Words") : t("Карточки", "Cards")} ·{" "}
            {items.length}
          </h2>
          <div className="scrolllist">
            <MoreList
              items={items}
              render={(v) => (
                <Row
                  key={v.id}
                  x={v}
                  onClick={() =>
                    scoped ? go(review + "/" + v.id) : openItem(v)
                  }
                  sub={
                    language
                      ? v.body
                      : v.due
                        ? dateText(v.due)
                        : t("Новая", "New")
                  }
                />
              )}
            />
          </div>
        </section>
      </div>
      {!language && !!items.length && (
        <div className="columns dashsection">
          <section>
            <h2>{t("Прогноз на неделю", "Next seven days")}</h2>
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date();
              d.setDate(d.getDate() + i + 1);
              return (
                <div className="line between" key={i}>
                  {dateText(d)}
                  <strong>
                    {
                      items.filter(
                        (n) => n.due && day(new Date(n.due)) === day(d),
                      ).length
                    }
                  </strong>
                </div>
              );
            })}
          </section>
          <section>
            <h2>
              {t("История ответов", "Review history")} · {history.length}
            </h2>
            <MoreList
              items={history}
              render={(h) => (
                <div key={h.id} className="line between">
                  <div>
                    {h.title}
                    <small>{dateText(h.created)}</small>
                  </div>
                  {labels[h.score! - 1]}
                </div>
              )}
            />
          </section>
        </div>
      )}
    </>
  );
}
