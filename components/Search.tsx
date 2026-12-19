import { useState, useMemo, useDeferredValue } from "react";
import { Dialog, useSpace } from "./ui";
import { ui, t, go, openItem, modal, norm, searchable } from "@/lib/db";
import { names, visible } from "@/lib/knowledge";
export default function Search() {
  return (
    <Dialog title={t("Поиск по моим материалам", "Search my materials")}>
      <Personal />
    </Dialog>
  );
}
export function Personal() {
  const { all } = useSpace(),
    user = ui((s) => s.user);
  const [q, Q] = useState(""),
    [kind, K] = useState(""),
    [pos, P] = useState(0),
    text = useDeferredValue(norm(q));
  const key = "queries-" + user;
  const history = JSON.parse(sessionStorage.getItem(key) || "[]") as string[];
  const items = useMemo(
    () =>
      visible(all)
        .filter(
          (x) => !["review", "session", "settings", "edge"].includes(x.kind),
        )
        .map((x) => ({ x, text: searchable(x) })),
    [all],
  );
  const results = items
    .filter(
      (a) =>
        (!kind || kind === a.x.kind) &&
        text.split(" ").every((w) => a.text.includes(w)),
    )
    .slice(0, 60);
  function choose(i: number) {
    if (!results[i]) return;
    if (q)
      sessionStorage.setItem(
        key,
        JSON.stringify([q, ...history.filter((s) => s !== q)].slice(0, 7)),
      );
    openItem(results[i].x);
  }
  return (
    <div className="stack">
      <input
        type="search"
        aria-label={t("Поиск", "Search")}
        placeholder={t(
          "Введите название, текст или тег",
          "Type a title, text or tag",
        )}
        data-initial-focus
        autoFocus
        value={q}
        onChange={(e) => {
          Q(e.target.value);
          P(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const n = Math.max(
              0,
              Math.min(
                results.length - 1,
                pos + (e.key === "ArrowDown" ? 1 : -1),
              ),
            );
            P(n);
            document
              .getElementById("result" + n)
              ?.scrollIntoView({ block: "nearest" });
          }
          if (e.key === "Enter") choose(pos);
        }}
      />
      <select
        value={kind}
        aria-label={t("Тип материала", "Material type")}
        onChange={(e) => {
          K(e.target.value);
          P(0);
        }}
      >
        <option value="">{t("Все материалы", "All materials")}</option>
        {Array.from(new Set(items.map((a) => a.x.kind))).map((k) => (
          <option key={k} value={k}>
            {names()[k]}
          </option>
        ))}
      </select>
      <button
        className="textlink"
        onClick={() => {
          go("explore/books");
          ui.setState({ seed: { question: q, sub: "external" } });
        }}
      >
        {t("Искать во внешних источниках", "Search external sources")} →
      </button>
      {!q && (
        <>
          <div className="row wrap">
            {history.map((s) => (
              <button key={s} className="chip" onClick={() => Q(s)}>
                {s}
              </button>
            ))}
          </div>
          <div className="row wrap">
            <button className="secondary" onClick={() => modal("import")}>
              {t("Добавить книгу", "Add book")}
            </button>
            <button className="secondary" onClick={() => modal("note")}>
              {t("Создать заметку", "Create note")}
            </button>
            <button className="secondary" onClick={() => go("graph")}>
              {t("Карта знаний", "Knowledge map")}
            </button>
          </div>
        </>
      )}
      <div>
        {results.map(({ x }, i) => (
          <button
            id={"result" + i}
            className={
              "line w-full justify-between " + (i === pos ? "active" : "")
            }
            key={x.id}
            onClick={() => choose(i)}
          >
            <span className="truncate">{x.title}</span>
            <small>{names()[x.kind]}</small>
          </button>
        ))}
        {q && !results.length && <p>{t("Ничего не найдено", "No results")}</p>}
      </div>
    </div>
  );
}
