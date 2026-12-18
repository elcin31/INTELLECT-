import { useEffectEvent, useEffect, useRef, useState } from "react";
import { Personal } from "./Search";
import { Cover } from "./Shelf";
import { classics, readClassic } from "@/lib/books";
import { norm, go } from "@/lib/db";
import { Comparison, Countries } from "./Comparison";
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
  ["wiki", "Справка", "Reference", "Философия"],
  ["science", "Наука", "Research", "Climate change"],

  ["language", "Языки", "Language", "knowledge"],
  ["economy", "Экономика", "Economics", "USA;DEU"],
  ["art", "Искусство", "Art", "Monet"],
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
class SourceError extends Error {}
function failureMessage(status: number) {
  switch (status) {
    case 408:
    case 504:
      return t(
        "Источник не успел ответить. Попробуйте ещё раз.",
        "The source timed out. Try again.",
      );
    case 424:
      return t(
        "Источник не настроен на сервере.",
        "This source is not configured.",
      );
    case 429:
      return t(
        "Слишком много запросов. Повторите позже.",
        "Too many requests. Try again later.",
      );
    case 400:
      return t(
        "Проверьте запрос и параметры поиска.",
        "Check the query and search options.",
      );
    default:
      return t(
        "Источник временно недоступен. Попробуйте позже.",
        "The source is unavailable. Try again later.",
      );
  }
}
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
  }).catch(() => {
    throw new SourceError(
      t(
        "Не удалось подключиться. Проверьте соединение и повторите поиск.",
        "Could not connect. Check your connection and try again.",
      ),
    );
  });
  if (!response.ok) throw new SourceError(failureMessage(response.status));
  return response.json();
}
export default function Explore() {
  const { id } = useSpace();
  const topic = id === "space" ? "science" : id === "history" ? "wiki" : id;
  const section = sections.find((v) => v[0] === topic) || sections[0];
  const group = section[0];
  const available = (process.env.KNOWLEDGE_ENABLED || "").split(",");
  const options = ids.filter(
    (k) =>
      k !== "pg" &&
      (!["google", "fred", "semantic"].includes(k) || available.includes(k)) &&
      (sources[k].group === group || (group === "science" && k === "nasa")),
  );
  const base = group === "science" ? "cross" : options[0];
  const selected = id === "space" ? "nasa" : ui.getState().route.split("/")[2];
  const [q, Q] = useState(() =>
    group === "economy" && selected !== "fred"
      ? "USA;DEU"
      : group === "books" && ui.getState().seed.sub === "external"
        ? ui.getState().seed.question || ""
        : "",
  );
  const exact =
    group === "science"
      ? q
          .trim()
          .match(
            /^(?:(?:https?:\/\/(?:dx\.)?doi\.org\/)|doi:\s*)?(10\.\d{4,9}\/\S+)$/i,
          )?.[1]
      : undefined;
  const combined = !exact && group === "science" && selected === "all";
  const p: Provider = exact
    ? "cross"
    : options.find((k) => k === selected) || base;
  const [field, M] = useState(p === "bank" ? Object.keys(indicators)[0] : ""),
    [lang, L] = useState(t("ru", "en"));
  const mode = exact ? "" : field;
  const readable =
    group === "books" && p === "ol" && mode !== "isbn" && mode !== "authors"
      ? classics
          .map((book, index) => ({ book, index }))
          .filter(({ book }) =>
            norm(book.title + " " + book.author).includes(norm(q.trim())),
          )
      : [];
  const [batches, B] = useState<Batch[]>([]),
    [busy, W] = useState(false),
    [failures, setFailures] = useState<
      { provider: Provider; message: string }[]
    >([]),
    [page, N] = useState(0),
    [filter, F] = useState(""),
    [oa, O] = useState(false),
    [doi, D] = useState(false),
    [pdf, A] = useState(false);
  const abort = useRef<AbortController | null>(null);
  // Ctrl+K can send a query while the target route is already mounted.
  const receive = useEffectEvent((query: string) => {
    clear();
    M("");
    Q(query);
  });
  useEffect(() => {
    if (ui.getState().seed.sub === "external") ui.setState({ seed: {} });
    const route = ui.getState().route;
    const unsubscribe = ui.subscribe(({ seed, route: next }) => {
      if (
        route === "explore/books" &&
        next === route &&
        seed.sub === "external"
      ) {
        receive(seed.question || "");
        ui.setState({ seed: {} });
      }
    });
    return () => {
      unsubscribe();
      abort.current?.abort();
    };
  }, []);
  function clear() {
    abort.current?.abort();
    B([]);
    N(0);
    W(false);
    setFailures([]);
    F("");
    O(false);
    D(false);
    A(false);
  }
  async function run(n: number, retry = false) {
    if (!q.trim()) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    W(true);
    setFailures([]);
    if (!retry) B([]);
    const jobs = retry
      ? failures.map((f) => f.provider)
      : combined && group === "science"
        ? (["cross", "pmc", "arxiv"] as Provider[])
        : [p];
    await Promise.all(
      jobs.map(async (k) => {
        try {
          const b = await request(k, exact || q, mode, n, lang, ctrl.signal);
          if (b.provider !== k || !Array.isArray(b.rows))
            throw Error(t("Некорректный ответ", "Invalid response"));
          if (!ctrl.signal.aborted) B((a) => [...a, b]);
        } catch (e) {
          if (!ctrl.signal.aborted)
            setFailures((prev) => [
              ...prev,
              {
                provider: k,
                message:
                  e instanceof SourceError
                    ? e.message
                    : t(
                        "Источник вернул некорректный ответ.",
                        "Invalid response from the source.",
                      ),
              },
            ]);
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
  if (id === "mine")
    return (
      <div className="explore">
        <SearchHeader personal />
        <Personal />
      </div>
    );
  return (
    <div className="explore">
      <SearchHeader />
      <nav className="topics">
        {sections.slice(0, 4).map(([key, ru, eng]) => (
          <a
            href={"#explore/" + key}
            key={key}
            aria-current={group === key ? "page" : undefined}
          >
            {t(ru, eng)}
          </a>
        ))}
        <details open={["art", "economy"].includes(group)}>
          <summary>{t("Ещё темы", "More topics")}</summary>
          {sections.slice(4).map(([key, ru, eng]) => (
            <a
              key={key}
              href={"#explore/" + key}
              aria-current={group === key ? "page" : undefined}
            >
              {t(ru, eng)}
            </a>
          ))}
        </details>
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
              if (exact) Q("");
              go("explore/" + group + "/" + e.target.value);
            }}
          >
            {group === "science" && (
              <option value="all">Crossref + Europe PMC + arXiv</option>
            )}
            {options.map((k) => (
              <option key={k} value={k}>
                {k === "gut" ? "Project Gutenberg · Gutendex" : sources[k].name}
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
          {!exact && !combined && (modes[p] || p === "bank") && (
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
          {p === "bank" ? (
            <Countries
              value={q}
              change={(v) => {
                clear();
                Q(v);
              }}
            />
          ) : (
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
              placeholder={
                p === "fred"
                  ? "GDP"
                  : p === "nasa"
                    ? "Apollo 11"
                    : mode === "isbn"
                      ? "ISBN"
                      : group === "books"
                        ? t("Книга или автор", "Book or author")
                        : section[3]
              }
            />
          )}
          <button className="primary" disabled={!q.trim() || busy}>
            <Search />
            {t("Найти", "Search")}
          </button>
        </div>
        <small>
          {p === "bank"
            ? t(
                "Сравнение за одинаковый период",
                "Compare over the same period",
              )
            : p === "fred"
              ? t("Введите код ряда FRED", "Enter a FRED series ID")
              : t(
                  "Запрос отправится только после нажатия «Найти».",
                  "Sent only when you search.",
                )}{" "}
          {exact && <span>{t("Точный поиск DOI", "Exact DOI lookup")} · </span>}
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
        {failures.map(({ provider, message }) => (
          <p key={provider}>
            <strong>{sources[provider].name}</strong> · {message}
          </p>
        ))}
      </div>
      {!busy && failures.length > 0 && (
        <button className="secondary" onClick={() => run(page, true)}>
          {t("Повторить", "Retry")}
        </button>
      )}
      {readable.length > 0 && (
        <section>
          <h2>{t("Можно читать сейчас", "Ready to read")}</h2>
          {readable.map(({ book, index }) => (
            <div key={index} className="readybook">
              <Cover book={book} />
              <div>
                <strong>{book.title}</strong>
                <small>{book.author}</small>
              </div>
              <button className="primary" onClick={() => readClassic(index)}>
                {t("Читать", "Read")}
              </button>
            </div>
          ))}
        </section>
      )}
      {!page && !busy && !failures.length && p !== "bank" && (
        <section>
          <h2>{t("Примеры запросов", "Try a search")}</h2>
          <div className="row wrap">
            {(p === "nasa"
              ? ["Apollo 11", "Mars", "Hubble"]
              : p === "gut"
                ? ["*", "Dickens"]
                : mode === "isbn"
                  ? ["9780141439518"]
                  : group === "science"
                    ? ["Climate change", "Game theory", "10.1038/nature12373"]
                    : group === "wiki"
                      ? ["Философия", "Рим", "Клеопатра", "Ренессанс"]
                      : group === "books"
                        ? ["Белые ночи", "Лев Толстой", "Jane Austen"]
                        : [section[3]]
            ).map((v) => (
              <button
                key={v}
                className="secondary"
                onClick={() => {
                  clear();
                  Q(v);
                }}
              >
                {v === "*" ? t("Популярные книги", "Popular books") : v}
              </button>
            ))}
          </div>
        </section>
      )}
      {group === "books" && !!batches.length && (
        <h2>{t("Каталог · ссылки без файла", "Catalog · links only")}</h2>
      )}
      {p === "bank" && results.length > 0 && (
        <Comparison rows={results} mode={mode} />
      )}
      {p !== "bank" && !!batches.length && (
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
          {group === "science" && p !== "nasa" && (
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
      {!busy && !failures.length && !!batches.length && !results.length && (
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
  const credit = joinText(s.name, x.author, x.year, creditFor(x), x.url);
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
          x.kind === "journal-article"
            ? t("Статья в журнале", "Journal article")
            : x.kind === "book"
              ? t("Книга", "Book")
              : x.kind === "author"
                ? t("Автор", "Author")
                : x.kind,
          x.year,
          new Date(x.at).toLocaleDateString(t("ru", "en")),
        )}
      </small>
      <h2>{x.title}</h2>
      {x.author && <p>{x.author}</p>}
      {x.body && <p className="excerpt">{x.body}</p>}
      {x.series && x.provider === "fred" && (
        <Comparison rows={[x]} mode="fred" />
      )}
      {x.doi && <p>DOI {x.doi}</p>}
      {x.cites !== undefined && (
        <p>
          {t("Цитирования", "Citations")} · {s.name} · {x.cites}
        </p>
      )}
      <small>{creditFor(x)}</small>
      <div className="row wrap">
        <button
          className="primary"
          onClick={() => (old ? openItem(old) : store(draft))}
        >
          {old
            ? t("Открыть запись", "Open saved")
            : s.group === "books"
              ? t("Сохранить ссылку", "Save link")
              : t("Сохранить", "Save")}
        </button>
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
      </div>
      <details>
        <summary>{t("Другие действия", "More actions")}</summary>
        <div className="row wrap">
          {" "}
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
      </details>
    </article>
  );
}
function joinText(...a: (string | undefined)[]) {
  return a.filter(Boolean).join(" · ");
}
function creditFor(x: Result) {
  return (
    x.license ||
    (x.provider === "ol"
      ? t(
          "Обложка и метаданные Open Library",
          "Cover and metadata from Open Library",
        )
      : x.provider === "arxiv"
        ? "arXiv"
        : x.provider === "datamuse"
          ? "Datamuse"
          : sources[x.provider].terms)
  );
}
function SearchHeader({ personal = false }: { personal?: boolean }) {
  return (
    <>
      <Header title={t("Поиск", "Search")} />
      <nav className="topics">
        <a href="#explore/books" aria-current={!personal ? "page" : undefined}>
          {t("В источниках", "Sources")}
        </a>
        <a href="#explore/mine" aria-current={personal ? "page" : undefined}>
          {t("В моих материалах", "My materials")}
        </a>
      </nav>
    </>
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
