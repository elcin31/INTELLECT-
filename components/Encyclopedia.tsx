import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { t, modal, openItem, norm, searchable } from "@/lib/db";
import { disciplines, names } from "@/lib/knowledge";
import { useSpace, Header, Row, MoreList, Empty } from "./ui";
import { Actions, Body } from "./Notes";
import { Attribution } from "./Catalog";
export default function Encyclopedia() {
  const { all, id } = useSpace(),
    [subject, G] = useState(""),
    [q, Q] = useState("");
  const rows = all.filter(
      (x) =>
        ["concept", "author"].includes(x.kind) &&
        (!subject || x.genre === subject) &&
        searchable(x).includes(norm(q)),
    ),
    x = rows.find((v) => v.id === id) || rows[0];
  return (
    <>
      <Header title={t("Энциклопедия", "Encyclopedia")}>
        <button className="secondary" onClick={() => modal("catalog")}>
          <Search />
          {t("Источники", "Sources")}
        </button>
        <button className="secondary" onClick={() => modal("author")}>
          <Plus />
          {names().author}
        </button>
        <button className="primary" onClick={() => modal("concept")}>
          <Plus />
          {names().concept}
        </button>
      </Header>
      <a className="textlink" href="#explore/wiki">
        {t("Поиск статей и иллюстраций", "Articles and images")} →
      </a>
      <div className="row wrap filters">
        <input
          type="search"
          placeholder={t("Поиск по энциклопедии", "Search encyclopedia")}
          aria-label={t("Поиск по энциклопедии", "Search encyclopedia")}
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label={t("Раздел", "Subject")}
          value={subject}
          onChange={(e) => G(e.target.value)}
        >
          <option value="">{t("Все дисциплины", "All subjects")}</option>
          {disciplines().map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {x ? (
        <div className="split">
          <div>
            <MoreList
              items={rows}
              render={(v) => (
                <Row
                  key={v.id}
                  x={v}
                  onClick={() => openItem(v)}
                  sub={v.genre || names()[v.kind]}
                />
              )}
            />
          </div>
          <article className="stack readingnote">
            <div className="between wrap">
              <h2>{x.title}</h2>
              <Actions x={x} />
            </div>
            <Body x={x} />
            <Attribution x={x} />
            {all
              .filter(
                (b) =>
                  b.parent === x.id ||
                  x.links?.includes(b.id) ||
                  b.links?.includes(x.id) ||
                  (b.kind === "book" && b.author === x.title),
              )
              .filter((b) =>
                ["note", "book", "concept", "research", "lesson"].includes(
                  b.kind,
                ),
              )
              .map((b) => (
                <Row key={b.id} x={b} onClick={() => openItem(b)} />
              ))}
            <button
              className="secondary"
              onClick={() => modal("note", { parent: x.id })}
            >
              {t("Добавить заметку", "Add note")}
            </button>
          </article>
        </div>
      ) : (
        <Empty
          action={
            <button className="secondary" onClick={() => modal("catalog")}>
              {t("Найти статью", "Find an article")}
            </button>
          }
        >
          {t(
            "Соберите свою энциклопедию из проверенных источников.",
            "Build your encyclopedia from cited sources.",
          )}
        </Empty>
      )}
    </>
  );
}
