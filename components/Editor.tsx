import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  Bold,
  Heading2,
  Italic,
  List,
  Link2,
  Table,
  Paperclip,
} from "lucide-react";
import {
  ui,
  db,
  t,
  day,
  fresh,
  go,
  save,
  toast,
  modal,
  safeUrl,
  type Entry,
  type Kind,
} from "@/lib/db";
import { names, types, disciplines, visible } from "@/lib/knowledge";
import { Dialog, Icon, Field, Delete, useSpace } from "./ui";
const tools = [
  [Bold, "**", "**"],
  [Italic, "_", "_"],
  [Heading2, "\n## ", ""],
  [List, "\n- ", ""],
  [Link2, "[[", "]]"],
  [Table, "\n| A | B |\n|---|---|\n|   |   |\n", ""],
] as const;
export default function Editor() {
  const message = ui((s) => s.message);
  const { all } = useSpace(),
    { modal: mode, seed } = ui.getState(),
    kind = mode as Kind;
  const [x, set] = useState<Entry>(() =>
    fresh({
      kind,
      title: "",
      date: ["program", "lesson", "research"].includes(kind) ? "" : day(),
      ...seed,
      ...(kind === "source" &&
      seed.parent &&
      all.find((n) => n.id === seed.parent)?.kind === "book"
        ? { parent: "", links: [seed.parent] }
        : {}),
    }),
  );
  const [pending, wait] = useState(false),
    [saved, savedAt] = useState(false),
    [changed, dirty] = useState(false);
  const deleted = useRef(false),
    committed = useRef(false),
    owner = useRef(db);
  const area = useRef<HTMLTextAreaElement>(null);
  const change = (v: Partial<Entry>) => {
    committed.current = false;
    dirty(true);
    savedAt(false);
    set((p) => ({ ...p, ...v }));
  };
  const note = kind === "note",
    auto = note || kind === "journal",
    title = names()[kind];
  const original = note
    ? all.find(
        (n) => n.kind === "book" && n.id === (seed.originBook ?? seed.parent),
      )
    : undefined;
  const history =
    seed.id && seed.body
      ? [seed.body, ...(seed.history || [])].slice(0, 20)
      : [];
  async function write() {
    const item = {
      ...x,
      title: x.title.trim() || x.body?.trim().slice(0, 64) || title,
      ...(auto ? { history } : {}),
      // Pin the original on reassignment only. Old entries need no migration.
      ...(original && x.parent !== original.id
        ? {
            originBook: original.id,
            ...(seed.at != null &&
            !seed.example &&
            seed.body &&
            !seed.history?.length
              ? { example: seed.body }
              : {}),
          }
        : {}),
      ...(kind === "edge" && x.title === ""
        ? { title: t("Связан с", "Linked to") }
        : {}),
    };
    return save(item);
  }
  const saveDraft = useEffectEvent((notify: boolean) => {
    if (
      auto &&
      changed &&
      !deleted.current &&
      !committed.current &&
      owner.current === db &&
      (x.title || x.body)
    )
      void write().then(() => {
        if (notify) savedAt(true);
      });
  });
  useEffect(() => {
    const flush = () => saveDraft(false);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);
  useEffect(() => {
    if (!changed || !auto || !(x.title || x.body)) return;
    const timeout = setTimeout(() => saveDraft(true), 650);
    return () => clearTimeout(timeout);
  }, [x, changed, auto]);
  const field = (
    key: keyof Entry,
    label: string,
    area = false,
    type = "text",
    required = false,
  ) => (
    <Field
      key={key}
      label={label}
      area={area}
      type={type}
      required={required}
      value={String(x[key] ?? "")}
      onChange={(v) => change({ [key]: v })}
    />
  );
  const select = (
    key: keyof Entry,
    label: string,
    items: Entry[],
    required = false,
  ) => (
    <label>
      {label}
      <select
        required={required}
        value={String(x[key] || "")}
        onChange={(e) => change({ [key]: e.target.value })}
      >
        <option value="">—</option>
        {items
          .filter((n) => n.id !== x.id)
          .map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
      </select>
    </label>
  );
  const of = (...k: Kind[]) => visible(all).filter((n) => k.includes(n.kind));
  const connect = of(
    "note",
    "book",
    "concept",
    "research",
    "program",
    "lesson",
    "character",
    "author",
    "event",
    "word",
    "highlight",
    "source",
    "card",
  );
  return (
    <Dialog title={title} inlineStatus>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!x.title.trim() && !x.body?.trim())
            return toast(t("Добавьте текст", "Add text"));
          if (x.url && !safeUrl(x.url))
            return toast(t("Проверьте ссылку", "Check the URL"));
          if (x.kind === "edge" && x.parent === x.target)
            return toast(
              t("Выберите разные записи", "Choose different entries"),
            );
          wait(true);
          try {
            const entry = await write();
            committed.current = true;
            modal();
            if (
              auto &&
              !seed.parent &&
              ui.getState().route.split("/")[0] === (note ? "notes" : "journal")
            )
              go((note ? "notes/" : "journal/") + entry.id);
            toast(t("Сохранено", "Saved"), note ? 2200 : 4600);
          } finally {
            wait(false);
          }
        }}
      >
        {note && (
          <label>
            {t("Тип", "Type")}
            <select
              value={x.sub || "note"}
              onChange={(e) => change({ sub: e.target.value })}
            >
              {Object.entries(types()).map(([key, v]) => (
                <option key={key} value={key}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === "edge" && (
          <>
            {select("parent", t("Откуда", "From"), connect, true)}
            {select("target", t("Куда", "To"), connect, true)}
            <label>
              {t("Отношение или свой вариант", "Relationship or custom label")}
              <input
                list="relations"
                required
                value={x.title}
                onChange={(e) => change({ title: e.target.value })}
              />
              <datalist id="relations">
                {t(
                  "Написал,Упоминает,Вдохновлён,Критикует,Противоречит,Поддерживает,Развивает,Относится к,Связан с,Родственник",
                  "Wrote,Mentions,Inspired by,Critiques,Contradicts,Supports,Develops,Part of,Related to,Relative",
                )
                  .split(",")
                  .map((r) => (
                    <option key={r}>{r}</option>
                  ))}
              </datalist>
            </label>
          </>
        )}
        {kind !== "edge" &&
          field(
            "title",
            kind === "card"
              ? t("Вопрос", "Question")
              : kind === "word"
                ? t("Слово", "Word")
                : t("Название", "Title"),
            false,
            "text",
            !auto,
          )}
        {kind === "card" && (
          <>
            <label>
              {t("Тип карточки", "Card format")}
              <select
                value={x.sub || ""}
                onChange={(e) => change({ sub: e.target.value })}
              >
                {t(
                  "Вопрос — ответ,Термин — определение,Автор — концепция,Событие — дата,Формула — объяснение,Цитата — источник,Свой тип",
                  "Question — answer,Term — definition,Author — concept,Event — date,Formula — explanation,Quote — source,Custom",
                )
                  .split(",")
                  .map((v) => (
                    <option key={v}>{v}</option>
                  ))}
              </select>
            </label>
            {field("collection", t("Колода", "Deck"))}
          </>
        )}
        {kind === "word" && (
          <>
            {field("language", t("Язык", "Language"))}
            {field("pronunciation", t("Произношение", "Pronunciation"))}
            {field("example", t("Пример", "Example"))}
            {field("context", t("Контекст", "Context"), true)}
          </>
        )}
        {["concept", "author", "program", "event"].includes(kind) && (
          <label>
            {t("Дисциплина", "Discipline")}
            <input
              list="domains"
              value={x.genre || ""}
              onChange={(e) => change({ genre: e.target.value })}
            />
            <datalist id="domains">
              {disciplines()
                .filter(
                  (v) => kind !== "program" || v !== t("Финансы", "Finance"),
                )
                .map((v) => (
                  <option key={v}>{v}</option>
                ))}
            </datalist>
          </label>
        )}
        {kind === "journal" && (
          <>
            {field("date", t("Дата", "Date"), false, "date")}
            <small>
              {t(
                "Что сегодня изменило мой взгляд на привычную вещь?",
                "What changed the way I see something familiar today?",
              )}
            </small>
          </>
        )}
        {kind === "lesson" && field("module", t("Модуль", "Module"))}
        {kind !== "edge" &&
          (auto ? (
            <div>
              {note && (
                <div className="row wrap">
                  {tools.map(([I, before, after], i) => (
                    <Icon
                      key={i}
                      title={
                        [
                          t("Жирный", "Bold"),
                          t("Курсив", "Italic"),
                          t("Заголовок", "Heading"),
                          t("Список", "List"),
                          t("Внутренняя ссылка", "Internal link"),
                          t("Таблица", "Table"),
                        ][i]
                      }
                      onClick={() => {
                        const el = area.current!;
                        el.setRangeText(
                          before +
                            el.value.slice(el.selectionStart, el.selectionEnd) +
                            after,
                          el.selectionStart,
                          el.selectionEnd,
                          "end",
                        );
                        change({ body: el.value });
                        el.focus();
                      }}
                    >
                      <I />
                    </Icon>
                  ))}
                </div>
              )}
              <textarea
                ref={area}
                aria-label={t("Текст", "Text")}
                placeholder={t("Ваш текст…", "Start writing…")}
                rows={7}
                value={x.body || ""}
                onChange={(e) => change({ body: e.target.value })}
              />
            </div>
          ) : (
            field(
              "body",
              kind === "card"
                ? t("Ответ", "Answer")
                : kind === "word"
                  ? t("Перевод", "Translation")
                  : t("Описание", "Description"),
              true,
              "text",
              ["word", "card"].includes(kind),
            )
          ))}
        {note && (
          <>
            <label className="row">
              <Paperclip />
              {t("Вложение до 8 МБ", "Attachment up to 8 MB")}
              <input
                type="file"
                className="max-w-48"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 8e6)
                    return toast(t("Слишком большой файл", "File too large"));
                  const id = crypto.randomUUID();
                  await db.files.put({ id, name: f.name, data: f });
                  change({ files: [...(x.files || []), id] });
                }}
              />
            </label>
            {field("author", t("Автор", "Author"))}
          </>
        )}
        {["research", "program", "lesson"].includes(kind) &&
          field("date", t("Срок", "Deadline"), false, "date")}
        {kind === "research" && (
          <>
            {field("status", t("Статус", "Status"))}
            {field(
              "question",
              t("Исследовательский вопрос", "Research question"),
            )}
            {field("hypothesis", t("Гипотезы", "Hypotheses"), true)}
            {field("plan", t("План", "Outline"), true)}
            {field("argument", t("Аргументы", "Arguments"), true)}
            {field("counter", t("Контраргументы", "Counterarguments"), true)}
            {field("draft", t("Черновик", "Draft"), true)}
            {field("conclusion", t("Выводы", "Conclusions"), true)}
          </>
        )}
        {kind === "lesson" && (
          <>
            {field("task", t("Задание", "Exercise"), true)}
            {field("question", t("Контрольный вопрос", "Quiz question"))}
            {field("answer", t("Правильный ответ", "Expected answer"))}
          </>
        )}
        {kind === "source" && (
          <>
            {select(
              "parent",
              t("Исследование", "Research"),
              of("research"),
              true,
            )}
            {field("author", t("Автор", "Author"))}
            {field("year", t("Год", "Year"))}
            {field("isbn", "ISBN / DOI")}
          </>
        )}
        {["character", "event"].includes(kind) && (
          <>
            {select("parent", t("Книга", "Book"), of("book"), true)}
            <label>
              {t("Видно с раздела", "Visible from section")}
              <input
                type="number"
                min={1}
                value={(x.chapter || 0) + 1}
                onChange={(e) =>
                  change({ chapter: Math.max(+e.target.value - 1, 0) })
                }
              />
            </label>
            {field(
              "argument",
              t("Конфликт и интерпретация", "Conflict and interpretation"),
              true,
            )}
            {field("context", t("Цитаты", "Quotes"), true)}
          </>
        )}
        {["note", "concept", "author", "research", "source", "lesson"].includes(
          kind,
        ) && field("url", t("Ссылка на источник", "Source link"), false, "url")}
        {!["edge", "source", "review"].includes(kind) &&
          field("tags", t("Теги через запятую", "Tags separated by commas"))}
        {(auto || kind === "concept") &&
          select("parent", t("Источник", "Source"), connect)}
        {original && x.parent !== original.id && (
          <small role="status">
            {t(
              "Исходный фрагмент и карточки останутся в книге",
              "The passage and cards will stay with",
            )}{" "}
            «{original.title}».
          </small>
        )}
        {["research", "lesson", "journal", "note", "concept"].includes(kind) &&
          connect.length > 0 && (
            <label>
              {t("Связанные материалы", "Linked material")}
              <select
                multiple
                value={x.links || []}
                onChange={(e) =>
                  change({
                    links: Array.from(e.target.selectedOptions, (o) => o.value),
                  })
                }
              >
                {connect
                  .filter((v) => v.id !== x.id)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
              </select>
            </label>
          )}
        <div
          className="between sticky bottom-0 py-2"
          style={{ background: "var(--surface)" }}
        >
          <button className="primary" type="submit" disabled={pending}>
            {t("Сохранить", "Save")}
          </button>
          <span role="status" className={message ? "editor-status" : "sr-only"}>
            {message}
          </span>
          {saved && !message && (
            <small role="status">{t("Автосохранение", "Autosaved")}</small>
          )}
          {seed.id && (
            <Delete
              entry={x}
              after={() => {
                deleted.current = true;
                modal();
              }}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
