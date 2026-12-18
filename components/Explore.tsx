import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Search, ArrowUpRight } from "lucide-react";
import { Header, useSpace, Dialog } from "./ui";
import {
  t,
  modal,
  save,
  toast,
  openItem,
  fresh,
  download,
  csv,
  en,
  ui,
  type Draft,
} from "@/lib/db";
import { bib } from "@/lib/bibliography";
import {
  ids,
  merge,
  sources,
  indicators,
  type Batch,
  type Provider,
} from "@/lib/api/registry";

const sections = [
  ["books", "Литература", "Literature", "Jane Austen"],
  ["wiki", "Энциклопедия", "Encyclopedia", "Философия"],
  ["science", "Наука", "Research", "Climate change"],
  ["history", "История", "History", "Рим"],
  ["language", "Языки", "Language", "knowledge"],
  ["economy", "Экономика", "Economics", "USA;DEU"],
  ["art", "Искусство", "Art", "Monet"],
  ["space", "Космос", "Cosmos", "Apollo 11"],
];
const modes: Partial<Record<Provider, string[]>> = {
  ol: ["author", "title", "isbn", "authors"],
  google: ["author", "title", "isbn"],
  arxiv: ["author", "category"],
  cross: ["author"],
  alex: ["authors", "institutions"],
  poetry: ["author"],
  gut: ["en", "ru"],
  pg: ["en", "ru"],
  datamuse: ["rel_syn", "rel_rhy", "sp", "sl"],
};
const labels: Record<string, string> = {
  author: "Автор",
  authors: "Авторы",
  title: "Название",
  isbn: "ISBN",
  institutions: "Организации",
  category: "Категория",
  rel_syn: "Синонимы",
  rel_rhy: "Рифмы",
  sp: "Написание",
  sl: "Созвучия",
  en: "English",
  ru: "Русский",
};
type Result = ReturnType<typeof merge>[number];
async function request(
  provider: Provider,
  q: string,
  mode: string,
  page: number,
  lang: string,
  signal: AbortSignal,
): Promise<Batch> {
  const response = await fetch("/api/knowledge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider, q, mode, page, lang }),
    signal,
  });
  if (!response.ok)
    throw Error(
      response.status === 424
        ? t("Требуется ключ сервера", "Server key required")
        : response.status === 429
          ? t("Лимит запросов. Повторите позже", "Rate limited. Try later")
          : response.status === 404
            ? t("Нет совпадений", "No matches")
            : "HTTP " + response.status,
    );
  return response.json();
}
export default function Explore() {
  const { id, all } = useSpace();
  const section = sections.find((x) => x[0] === id) || sections[0];
  const group = section[0] === "history" ? "wiki" : section[0];
  const options = ids.filter((k) => sources[k].group === group);
  const [p, P] = useState<Provider>(options[0]),
    [q, Q] = useState(() => ui.getState().seed.question || ""),
    [mode, M] = useState(group === "economy" ? Object.keys(indicators)[0] : ""),
    [lang, L] = useState(t("ru", "en"));
  const [batches, B] = useState<Batch[]>([]),
    [busy, W] = useState(false),
    [error, E] = useState(""),
    [page, N] = useState(0),
    [filter, F] = useState(""),
    [oa, O] = useState(false),
    [doi, D] = useState(false),
    [pdf, A] = useState(false),
    [combined, C] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  function clear() {
    abort.current?.abort();
    B([]);
    N(0);
    W(false);
    E("");
    F("");
    O(false);
    D(false);
    A(false);
  }
  async function run(n: number) {
    if (!q.trim()) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    W(true);
    E("");
    B([]);
    const jobs =
      combined && group === "science"
        ? (["cross", "pmc", "arxiv"] as Provider[])
        : [p];
    await Promise.all(
      jobs.map(async (k) => {
        try {
          const b = await request(k, q, mode, n, lang, ctrl.signal);
          if (!ctrl.signal.aborted) B((a) => [...a, b]);
        } catch (e) {
          if (!ctrl.signal.aborted)
            E((a) => a + " " + sources[k].name + " · " + (e as Error).message);
        }
      }),
    );
    if (!ctrl.signal.aborted) {
      N(n);
      W(false);
    }
  }
  const results = merge(batches).filter(
    (x) =>
      (!oa || x.oa || x.pdf) &&
      (!doi || x.doi) &&
      (!pdf || x.pdf) &&
      [x.title, x.author, x.year, x.kind, x.body]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  const source = sources[p];
  return (
    <div className="explore">
      <Header title={t("Открытия", "Explore")} />
      <nav className="topics">
        {sections.map(([key, ru, eng]) => (
          <a
            href={"#explore/" + key}
            key={key}
            aria-current={section[0] === key ? "page" : undefined}
          >
            {t(ru, eng)}
          </a>
        ))}
      </nav>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(1);
        }}
      >
        <div className="row wrap">
          <select
            aria-label={t("Источник", "Source")}
            value={combined ? "all" : p}
            onChange={(e) => {
              clear();
              C(e.target.value === "all");
              P(
                e.target.value === "all"
                  ? "cross"
                  : (e.target.value as Provider),
              );
              M(e.target.value === "bank" ? Object.keys(indicators)[0] : "");
            }}
          >
            {group === "science" && (
              <option value="all">Crossref + Europe PMC + arXiv</option>
            )}
            {options.map((k) => (
              <option key={k} value={k}>
                {sources[k].name}
              </option>
            ))}
          </select>
          {group === "wiki" || p === "wikt" ? (
            <select
              aria-label={t("Язык", "Language")}
              value={lang}
              onChange={(e) => {
                clear();
                L(e.target.value);
              }}
            >
              <option value="ru">Русский</option>
              <option value="en">English</option>
            </select>
          ) : null}
          {!combined && (modes[p] || p === "bank") && (
            <select
              aria-label={t("Параметр", "Field")}
              value={mode}
              onChange={(e) => {
                clear();
                M(e.target.value);
              }}
            >
              {p === "bank" ? (
                Object.entries(indicators).map(([v, name]) => (
                  <option value={v} key={v}>
                    {en() ? v : name}
                  </option>
                ))
              ) : (
                <>
                  <option value="">{t("Общий поиск", "General search")}</option>
                  {modes[p]?.map((k) => (
                    <option key={k} value={k}>
                      {en() ? k : labels[k]}
                    </option>
                  ))}
                </>
              )}
            </select>
          )}
        </div>
        <div className="lookup">
          <input
            type="search"
            maxLength={160}
            required
            value={q}
            aria-label={t("Запрос", "Query")}
            onChange={(e) => {
              clear();
              Q(e.target.value);
            }}
            placeholder={p === "fred" ? "GDP" : section[3]}
          />
          <button className="primary" disabled={!q.trim() || busy}>
            <Search />
            {t("Найти", "Search")}
          </button>
        </div>
        <small>
          {p === "bank"
            ? t(
                "Коды стран ISO через точку с запятой",
                "ISO country codes separated by semicolons",
              )
            : p === "fred"
              ? t("Введите код ряда FRED", "Enter a FRED series ID")
              : t(
                  "Запрос отправится только после нажатия «Найти».",
                  "Sent only when you search.",
                )}{" "}
          {!combined && (
            <a
              href={source.docs}
              className="textlink"
              target="_blank"
              rel="noreferrer"
            >
              {source.name} <ArrowUpRight size={14} />
            </a>
          )}
        </small>
      </form>
      <div role="status">
        {busy && t("Идёт поиск…", "Searching…")}
        {error}
      </div>
      {!page && !busy && !error && (
        <section>
          <h2>{t("С чего начать", "Starting points")}</h2>
          {sections
            .filter((x) => x[0] === section[0])
            .map((x) => (
              <div className="row wrap" key={x[0]}>
                {[
                  x[3],
                  ...(
                    {
                      books: ["Лев Толстой", "Franz Kafka"],
                      science: ["Game theory", "10.1038/nature12373"],
                      wiki: ["Этика", "Теория игр"],
                      history: ["Клеопатра", "Ренессанс"],
                      economy: ["JPN;CHN", "FRA;ITA"],
                      language: ["book", "learn"],
                      art: ["Van Gogh", "Hokusai"],
                      space: ["Mars", "Hubble"],
                    } as Record<string, string[]>
                  )[x[0]],
                ].map((v) => (
                  <button key={v} className="secondary" onClick={() => Q(v)}>
                    {v}
                  </button>
                ))}
              </div>
            ))}
          {!!all.filter((a) => a.target?.startsWith("ext:")).length && (
            <>
              <h2>{t("Сохранённые материалы", "Saved materials")}</h2>
              {all
                .filter((a) => a.target?.startsWith("ext:"))
                .slice(0, 12)
                .map((a) => (
                  <button
                    className="line w-full"
                    key={a.id}
                    onClick={() => openItem(a)}
                  >
                    {a.title}
                  </button>
                ))}
            </>
          )}
        </section>
      )}
      {!!batches.length && (
        <div className="row wrap filters">
          <input
            type="search"
            placeholder={t(
              "Автор, год, тип, тема на странице",
              "Author, year, type or subject on page",
            )}
            aria-label={t("Фильтр", "Filter")}
            value={filter}
            onChange={(e) => F(e.target.value)}
          />
          {group === "science" && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={oa}
                  onChange={(e) => O(e.target.checked)}
                />{" "}
                {t("Открытый доступ", "Open access")}
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={doi}
                  onChange={(e) => D(e.target.checked)}
                />{" "}
                DOI
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={pdf}
                  onChange={(e) => A(e.target.checked)}
                />{" "}
                PDF
              </label>
            </>
          )}
        </div>
      )}
      {!busy && !!batches.length && !results.length && (
        <p>{t("Нет совпадений", "No matches")}</p>
      )}
      {results.map((x) => (
        <RecordView key={x.key} x={x} />
      ))}
      {!!page && (
        <div className="row wrap">
          {page > 1 && (
            <button className="secondary" onClick={() => run(page - 1)}>
              ← {page - 1}
            </button>
          )}
          {page < 30 && batches.some((b) => b.more) && (
            <button className="secondary" onClick={() => run(page + 1)}>
              {t("Далее", "Next")} →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function RecordView({ x }: { x: Result }) {
  const { all } = useSpace(),
    s = sources[x.provider],
    key = "ext:" + (x.doi?.toLowerCase() || x.key);
  const [project, setProject] = useState(""),
    [zoom, Z] = useState(false);
  const old = all.find(
    (a) => a.target === key && a.kind !== "source" && a.kind !== "lesson",
  );
  const credit = joinText(
    s.name,
    x.author,
    x.year,
    x.license || s.terms,
    x.url,
  );
  const draft: Draft = {
    kind:
      s.group === "language"
        ? "word"
        : s.group === "wiki" || x.kind === "author"
          ? x.kind === "author"
            ? "author"
            : "concept"
          : "note",
    title: x.title,
    target: key,
    author: x.author,
    year: x.year,
    body: [
      x.body,
      x.series?.map(([date, value]) => date + " · " + value).join("\n"),
      credit,
    ]
      .filter(Boolean)
      .join("\n\n"),
    url: x.url,
    at: x.at,
    isbn: x.doi,
    tags: s.name,
    collection: s.group === "books" ? "catalog" : undefined,
  };
  const parent = all.find((a) => a.id === project);
  const source = { ...draft, kind: "source" as const, sub: s.name };
  async function store(item: Draft) {
    try {
      await save(item);
      toast(t("Сохранено", "Saved"));
    } catch {
      toast(t("Не удалось сохранить", "Save failed"));
    }
  }
  return (
    <article className="finding">
      {x.image && (
        <button className="artwork" onClick={() => Z(true)}>
          <Image
            loading="lazy"
            unoptimized
            width={420}
            height={320}
            alt={x.title}
            src={x.image}
          />
        </button>
      )}
      {zoom && x.image && (
        <Dialog title={x.title} onDismiss={() => Z(false)}>
          <a href={x.image} rel="noreferrer" target="_blank">
            <Image
              unoptimized
              width={900}
              height={700}
              alt={x.title}
              src={x.image}
            />
          </a>
        </Dialog>
      )}
      <small>
        {joinText(
          s.name,
          x.kind,
          x.year,
          new Date(x.at).toLocaleDateString(t("ru", "en")),
        )}
      </small>
      <h2>{x.title}</h2>
      {x.author && <p>{x.author}</p>}
      {x.body && <p className="excerpt">{x.body}</p>}
      {x.series && <Series x={x} />}
      {x.doi && <p>DOI {x.doi}</p>}
      {x.cites !== undefined && (
        <p>
          {t("Цитирования", "Citations")} · {s.name} · {x.cites}
        </p>
      )}
      <small>{x.license || s.terms}</small>
      <div className="row wrap">
        <a className="textlink" target="_blank" rel="noreferrer" href={x.url}>
          {t("Оригинал", "Original")} <ArrowUpRight size={15} />
        </a>
        {x.pdf && (
          <a className="textlink" href={x.pdf} target="_blank" rel="noreferrer">
            PDF ↗
          </a>
        )}
        {x.audio && (
          <a
            className="textlink"
            href={x.audio}
            target="_blank"
            rel="noreferrer"
          >
            {t("Произношение", "Audio")} ↗
          </a>
        )}
        <button
          className="secondary"
          onClick={() => (old ? openItem(old) : store(draft))}
        >
          {old ? t("Открыть запись", "Open saved") : t("Сохранить", "Save")}
        </button>
        <button
          onClick={() =>
            modal("note", {
              ...draft,
              kind: "note",
              target: undefined,
              body: credit,
            })
          }
        >
          {t("Заметка", "Note")}
        </button>
        <button
          onClick={() =>
            modal("note", {
              ...draft,
              kind: "note",
              sub: "quote",
              target: undefined,
              body: "",
            })
          }
        >
          {t("Цитата", "Quote")}
        </button>
        <button
          onClick={() =>
            modal("card", { title: x.title, body: draft.body, url: x.url })
          }
        >
          {t("Карточка", "Flashcard")}
        </button>
        {old && (
          <button onClick={() => modal("edge", { parent: old.id })}>
            {t("Связать", "Connect")}
          </button>
        )}
      </div>
      <details>
        <summary>
          {t("Учебный план и библиография", "Study plan and bibliography")}
        </summary>
        <div className="row wrap">
          <select
            aria-label={t("Назначение", "Destination")}
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">
              {t("Программа или исследование", "Course or project")}
            </option>
            {all
              .filter((a) => ["research", "program"].includes(a.kind))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
          </select>
          {parent && (
            <button
              className="secondary"
              disabled={all.some(
                (a) => a.parent === project && a.target === key,
              )}
              onClick={() =>
                store({
                  ...source,
                  parent: project,
                  kind: parent.kind === "research" ? "source" : "lesson",
                })
              }
            >
              {t("Добавить", "Add")}
            </button>
          )}
          {[false, true].map((r) => (
            <button
              key={String(r)}
              onClick={() =>
                download(
                  r ? "citation.ris" : "citation.bib",
                  bib([fresh(source)], r),
                )
              }
            >
              {r ? "RIS" : "BibTeX"}
            </button>
          ))}
        </div>
      </details>
    </article>
  );
}
function joinText(...a: (string | undefined)[]) {
  return a.filter(Boolean).join(" · ");
}
function Series({ x }: { x: Result }) {
  const [from, F] = useState("2000"),
    [to, T] = useState(""),
    [point, P] = useState("");
  const data = x.series!.filter(
    ([date]) => date >= from && (!to || date.slice(0, 4) <= to),
  );
  const values = data.map((a) => a[1]),
    min = Math.min(...values),
    max = Math.max(...values);
  return (
    <div>
      <div className="row wrap">
        {[from, to].map((v, i) => (
          <input
            key={i}
            style={{ width: 110 }}
            value={v}
            inputMode="numeric"
            maxLength={4}
            aria-label={i ? t("По год", "Through") : t("С года", "From")}
            placeholder={i ? "2026" : "2000"}
            onChange={(e) => (i ? T : F)(e.target.value.replace(/\D/g, ""))}
          />
        ))}
        <button
          onClick={() =>
            download(
              "series.csv",
              csv([["Date", x.title], ...data]),
              "text/csv",
            )
          }
        >
          CSV
        </button>
      </div>
      {data.length ? (
        <>
          <svg
            style={{ width: "100%", height: 160 }}
            viewBox="0 0 600 160"
            aria-label={x.title}
            role="img"
          >
            {data.map(([d, v], i) => {
              const a = 6 + (588 * i) / Math.max(1, data.length - 1),
                b = 146 - (130 * (v - min)) / (max - min || 1);
              return (
                <circle
                  key={d}
                  cx={a}
                  cy={b}
                  r="4"
                  fill="currentColor"
                  onPointerEnter={() => P(d + " · " + v.toLocaleString())}
                  onClick={() => P(d + " · " + v.toLocaleString())}
                >
                  <title>{d + " · " + v}</title>
                </circle>
              );
            })}
          </svg>
          <output>{point || data.at(-1)?.join(" · ")}</output>
          <details>
            <summary>{t("Данные", "Data")}</summary>
            {data.map(([d, v]) => (
              <p key={d}>
                {d} · {v.toLocaleString()}
              </p>
            ))}
          </details>
        </>
      ) : (
        t("Нет данных", "No observations")
      )}
    </div>
  );
}
export function Definition() {
  const { seed } = ui.getState(),
    word = seed.title || "";
  const [batch, B] = useState<Batch>(),
    [err, E] = useState("");
  useEffect(() => {
    const c = new AbortController();
    void request("dict", word, "", 1, "en", c.signal)
      .then(B)
      .catch((e) => {
        if (!c.signal.aborted) E(e.message);
      });
    return () => c.abort();
  }, [word]);
  const x = batch?.rows[0];
  return (
    <Dialog title={word}>
      <p role="status">
        {err ||
          x?.body ||
          (batch
            ? t("Нет определения", "No definition")
            : t("Поиск…", "Looking up…"))}
      </p>
      {x && (
        <a href={x.url} target="_blank" rel="noreferrer" className="textlink">
          Free Dictionary API · {x.license}
        </a>
      )}
      <div className="row wrap">
        <button
          className="primary"
          onClick={() =>
            modal("word", {
              ...seed,
              body: x?.body || "",
              url: x?.url,
              language: "English",
              example: seed.context,
            })
          }
        >
          {t("В словарь", "Save word")}
        </button>
        <button onClick={() => modal("card", { ...seed, body: x?.body || "" })}>
          {t("Карточка", "Flashcard")}
        </button>
      </div>
    </Dialog>
  );
}
