import { useState } from "react";
import { useSpace, Header, Row, Empty } from "./ui";
import { visible, names } from "@/lib/knowledge";
import { t, modal, patch, db, fresh, go } from "@/lib/db";
import { MapView } from "./Graph";
import { classics, readClassic } from "@/lib/books";
export default function Atlas() {
  const { all, id } = useSpace(),
    books = all.filter((x) => x.kind === "book");
  const selected = all.find((x) => x.id === id);
  const book =
    books.find((x) => x.id === id || x.id === selected?.parent) || books[0];
  const nodes = visible(all)
    .filter(
      (x) => ["character", "event"].includes(x.kind) && x.parent === book?.id,
    )
    .sort((a, b) => (a.chapter || 0) - (b.chapter || 0));
  const links = all.filter(
    (x) =>
      x.kind === "edge" &&
      nodes.some((n) => n.id === x.parent) &&
      nodes.some((n) => n.id === x.target),
  );
  const [pick, S] = useState(id),
    x = nodes.find((x) => x.id === pick);
  async function example() {
    const a = fresh({
        kind: "character",
        title: "Рассказчик",
        parent: book.id,
        chapter: 0,
        body: "Молодой петербуржец, привыкший к одиночным прогулкам. В первой встрече особенно заметна его робость.",
      }),
      b = fresh({
        kind: "character",
        title: "Настенька",
        parent: book.id,
        chapter: 1,
        body: "Собеседница рассказчика. Её собственная история меняет направление разговора.",
      });
    await db.items.bulkPut([
      a,
      b,
      fresh({ kind: "edge", title: "Собеседники", parent: a.id, target: b.id }),
    ]);
  }
  return (
    <>
      <Header title={t("Персонажи", "Characters")}>
        {book && (
          <>
            <button
              className="secondary"
              onClick={() => modal("event", { parent: book.id })}
            >
              {names().event}
            </button>
            <button
              className="primary"
              onClick={() => modal("character", { parent: book.id })}
            >
              {t("Новый персонаж", "New character")}
            </button>
          </>
        )}
      </Header>
      {!book ? (
        <Empty
          action={
            <button className="secondary" onClick={() => readClassic(0)}>
              {t("Читать «Белые ночи»", "Read White Nights")}
            </button>
          }
        >
          {t(
            "Сначала откройте художественное произведение.",
            "Open a work of fiction first.",
          )}
        </Empty>
      ) : (
        <>
          <div className="row filters wrap">
            <select
              aria-label={names().book}
              value={book.id}
              onChange={(e) => go("atlas/" + e.target.value)}
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
            <label className="row">
              <input
                type="checkbox"
                key={book.id}
                defaultChecked={!book.spoilers}
                onChange={(e) =>
                  patch(book.id, { spoilers: !e.target.checked })
                }
              />
              {t(
                "Скрывать спойлеры после раздела",
                "Hide spoilers after section",
              )}{" "}
              {(book.chapter || 0) + 1}
            </label>
            {nodes.length > 1 && (
              <button
                className="secondary"
                onClick={() =>
                  modal("edge", { parent: nodes[0].id, target: nodes[1].id })
                }
              >
                {t("Связать", "Link")}
              </button>
            )}
          </div>
          <div className="graphlayout">
            <div>
              {nodes.length ? (
                <MapView nodes={nodes} edges={links} onSelect={S} />
              ) : (
                <Empty
                  action={
                    book.url === classics[0].url &&
                    !all.some(
                      (x) => x.kind === "character" && x.parent === book.id,
                    ) && (
                      <button className="secondary" onClick={example}>
                        {t(
                          "Добавить разбор «Белых ночей»",
                          "Add White Nights example",
                        )}
                      </button>
                    )
                  }
                >
                  {t(
                    "Пока нет персонажей в прочитанных разделах.",
                    "No characters in the sections read so far.",
                  )}
                </Empty>
              )}
            </div>
            <div>
              {x && (
                <div className="stack">
                  <h3>{x.title}</h3>
                  <p>{x.body}</p>
                  <p>{x.argument}</p>
                  <blockquote>{x.context}</blockquote>
                  <button
                    className="secondary"
                    onClick={() => modal(x.kind, x)}
                  >
                    {t("Править", "Edit")}
                  </button>
                </div>
              )}
              {nodes.map((n) => (
                <Row
                  key={n.id}
                  x={n}
                  onClick={() => S(n.id)}
                  sub={names()[n.kind] + " · " + ((n.chapter || 0) + 1)}
                />
              ))}
              {links.map((n) => (
                <Row key={n.id} x={n} onClick={() => modal("edge", n)} />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
