import { t, modal, openItem, download } from "@/lib/db";
import { Header, Row, Empty, useSpace } from "./ui";
import { Actions } from "./Notes";
import { Attribution } from "./Catalog";
import { bib } from "@/lib/bibliography";
import { Plus, Search } from "lucide-react";
export default function Research() {
  const { all, id } = useSpace(),
    rows = all.filter((x) => x.kind === "research"),
    p = rows.find((x) => x.id === id);
  if (!p)
    return (
      <>
        <Header
          title={t("Исследования", "Research")}
          add={() => modal("research", { date: "" })}
        />
        <a className="textlink" href="#explore/science">
          {t("Поиск публикаций", "Research Explorer")} →
        </a>
        {rows.length ? (
          rows.map((n) => (
            <Row
              key={n.id}
              x={n}
              onClick={() => openItem(n)}
              sub={[n.status, n.question, n.date].filter(Boolean).join(" · ")}
            />
          ))
        ) : (
          <Empty>
            {t(
              "Начните с вопроса. Добавьте гипотезу, аргументы и первоисточники.",
              "Start with a question. Add your hypothesis, reasoning and sources.",
            )}
          </Empty>
        )}
      </>
    );
  const sources = all.filter((x) => x.kind === "source" && x.parent === id);
  const related = all.filter(
    (x) => p.links?.includes(x.id) || (x.parent === id && x.kind === "note"),
  );
  const parts = [
    [t("Описание", "Description"), p.body],
    [t("Вопрос", "Question"), p.question],
    [t("Гипотезы", "Hypotheses"), p.hypothesis],
    [t("План", "Plan"), p.plan],
    [t("Аргументы", "Arguments"), p.argument],
    [t("Контраргументы", "Counterarguments"), p.counter],
    [t("Черновик", "Draft"), p.draft],
    [t("Выводы", "Conclusions"), p.conclusion],
  ].filter((v) => v[1]);
  const refs = Array.from(
    new Map(
      [...sources, ...related.filter((x) => x.kind === "book")].map((n) => [
        n.id,
        n,
      ]),
    ).values(),
  );
  const md = [
    "# " + p.title,
    p.status,
    p.date,
    ...parts.map(([k, v]) => "## " + k + "\n\n" + v),
    ...related.map((x) => "[[" + x.title + "]]\n\n" + (x.body || "")),
    "## " + t("Библиография", "Bibliography"),
    ...refs.map(
      (x) =>
        "- " +
        [x.title, x.author, x.year, x.isbn, x.url, x.body]
          .filter(Boolean)
          .join(". "),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
  return (
    <>
      <Header title={p.title} back="research">
        <Actions x={p} />
      </Header>
      <div className="row wrap noprint mb-5">
        <button
          className="secondary"
          onClick={() => download(p.title + ".md", md)}
        >
          Markdown
        </button>
        <button className="secondary" onClick={() => window.print()}>
          {t("Печать / PDF", "Print / PDF")}
        </button>
        <button
          className="secondary"
          onClick={() => modal("note", { parent: id })}
        >
          {t("Заметка", "Note")}
        </button>
      </div>
      <div className="graphlayout">
        <article className="stack">
          <small>
            {p.status} {p.date}
          </small>
          {!parts.length && (
            <button
              className="capture noprint"
              onClick={() => modal("research", p)}
            >
              {t(
                "Сформулируйте вопрос и запишите гипотезу…",
                "Write your question and hypothesis…",
              )}
            </button>
          )}
          {parts.map(([k, v]) => (
            <section key={k}>
              <h3>{k}</h3>
              <p className="prose whitespace-pre-line mt-2">{v}</p>
            </section>
          ))}
          {related.map((n) => (
            <div key={n.id}>
              <button className="textlink" onClick={() => openItem(n)}>
                {n.title}
              </button>
              <p>{n.body}</p>
            </div>
          ))}
        </article>
        <section className="stack">
          <h2>{t("Библиография", "Bibliography")}</h2>
          <div className="row wrap">
            <button
              className="secondary"
              onClick={() => modal("source", { parent: id })}
            >
              <Plus />
              {t("Источник", "Source")}
            </button>
            <button className="textlink" onClick={() => modal("catalog")}>
              <Search /> DOI / ISBN
            </button>
          </div>
          {refs.map((n) => (
            <div key={n.id}>
              <strong>{n.title}</strong>
              <p>
                {n.author} {n.year} {n.isbn}
              </p>
              <p>{n.body}</p>
              <Attribution x={n} />
              {n.kind === "source" && (
                <button className="textlink" onClick={() => modal("source", n)}>
                  {t("Править", "Edit")}
                </button>
              )}
            </div>
          ))}
          {!!refs.length && (
            <div className="row">
              <button
                className="secondary"
                onClick={() => download("sources.bib", bib(refs))}
              >
                BibTeX
              </button>
              <button
                className="secondary"
                onClick={() => download("sources.ris", bib(refs, true))}
              >
                RIS
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
