import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Paperclip, PenLine, Layers, Network } from "lucide-react";
import {
  t,
  db,
  ui,
  dateText,
  go,
  download,
  modal,
  openItem,
  norm,
  searchable,
  day,
  type Entry,
} from "@/lib/db";
import { markdown, network, types } from "@/lib/knowledge";
import { Header, Row, MoreList, Icon, Empty, useSpace } from "./ui";
function FileView({ id }: { id: string }) {
  const f = useLiveQuery(() => db.files.get(id), [id]),
    preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = preview.current;
    if (!image || !f) return;
    const url = URL.createObjectURL(f.data);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [f]);
  return f ? (
    <div>
      {/^image\/(png|jpeg|webp|gif)$/.test(f.data.type) && (
        // oxlint-disable-next-line next/no-img-element -- Private IndexedDB attachment with local blob URL and unknown intrinsic dimensions.
        <img ref={preview} alt={f.name} className="max-h-72" />
      )}
      <button onClick={() => download(f.name, f.data)}>
        <Paperclip />
        {f.name}
      </button>
    </div>
  ) : (
    <small>
      {t("Вложение на другом устройстве", "Attachment on another device")}
    </small>
  );
}
export function Actions({ x }: { x: Entry }) {
  const { all } = useSpace();
  return (
    <div className="row wrap">
      <Icon title={t("Редактировать", "Edit")} onClick={() => modal(x.kind, x)}>
        <PenLine />
      </Icon>
      <Icon
        title={t("Создать карточку", "Create card")}
        onClick={() =>
          modal("card", { parent: x.id, title: x.title, body: x.body })
        }
      >
        <Layers />
      </Icon>
      {x.kind !== "journal" && (
        <Icon title={t("На карте", "Map")} onClick={() => go("graph/" + x.id)}>
          <Network />
        </Icon>
      )}
      {x.kind !== "research" && (
        <Icon
          title={t("Скачать Markdown", "Download Markdown")}
          onClick={() => download(x.title + ".md", markdown(x, all))}
        >
          <Download />
        </Icon>
      )}
    </div>
  );
}
export function Body({ x }: { x: Entry }) {
  const { all } = useSpace();
  const text = (x.body || "").replace(/\[\[([^\]]+)\]\]/g, (raw, k) => {
    const a = all.find((n) => n.kind === "note" && norm(n.title) === norm(k));
    return a ? "[" + k + "](#notes/" + a.id + ")" : raw;
  });
  return (
    <div className="prose">
      <Markdown
        remarkPlugins={[gfm]}
        components={{
          img: ({ alt }) => <span>{alt}</span>,
          a: ({ href, children }) => (
            <a
              href={href}
              target={href?.startsWith("#") ? "_self" : "_blank"}
              rel="noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {text}
      </Markdown>
      {x.files?.map((id) => (
        <FileView key={id} id={id} />
      ))}
    </div>
  );
}
export default function Notes() {
  const { id, all } = useSpace(),
    journal = ui((s) => s.route.startsWith("journal")),
    [q, Q] = useState(""),
    [date, D] = useState(""),
    [type, U] = useState("");
  const kind = journal ? "journal" : "note",
    rows = all.filter(
      (x) =>
        x.kind === kind &&
        searchable(x).includes(norm(q)) &&
        (!date || !journal || x.date === date) &&
        (!type || (x.sub || "note") === type),
    ),
    x = rows.find((x) => x.id === id) || rows[0];
  const graph = network(all),
    related = x
      ? graph.edges
          .filter((e) => e.target === x.id || e.parent === x.id)
          .map((e) => graph.map.get(e.parent === x.id ? e.target! : e.parent!)!)
          .filter(Boolean)
      : [],
    source = all.find((a) => a.id === x?.parent);
  return (
    <>
      <Header
        title={journal ? t("Дневник", "Journal") : t("Заметки", "Notes")}
        add={() => modal(kind, journal ? { date: date || day() } : {})}
      />
      <div className="split">
        <div>
          <div className="stack">
            <input
              type="search"
              aria-label={t("Поиск записей", "Search entries")}
              placeholder={t("Текст или тег", "Text or tag")}
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            {journal ? (
              <>
                <input
                  type="date"
                  aria-label={t("Календарь", "Calendar")}
                  value={date}
                  onChange={(e) => D(e.target.value)}
                />
                <div className="row wrap">
                  {[
                    ...new Set(
                      all
                        .filter((v) => v.kind === "journal" && v.date)
                        .map((v) => v.date!),
                    ),
                  ]
                    .sort()
                    .reverse()
                    .slice(0, 10)
                    .map((d) => (
                      <button
                        key={d}
                        className="chip"
                        aria-pressed={date === d}
                        onClick={() => D(d === date ? "" : d)}
                      >
                        {d}
                      </button>
                    ))}
                </div>
                <small>
                  {t(
                    "Личные записи на этом устройстве",
                    "Private entries on this device",
                  )}
                </small>
              </>
            ) : (
              <select
                aria-label={t("Тип", "Type")}
                value={type}
                onChange={(e) => U(e.target.value)}
              >
                <option value="">{t("Все типы", "All types")}</option>
                {Object.entries(types()).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="scrolllist">
            <MoreList
              items={rows}
              render={(v) => (
                <Row
                  key={v.id}
                  x={v}
                  onClick={() => openItem(v)}
                  sub={
                    (journal ? v.date : dateText(v.updated)) +
                    " · " +
                    (v.tags ||
                      types()[
                        (v.sub || "note") as keyof ReturnType<typeof types>
                      ] ||
                      "")
                  }
                />
              )}
            />
          </div>
        </div>
        {x ? (
          <div className="stack readingnote">
            <div className="between wrap">
              <small>{journal ? x.date : dateText(x.updated)}</small>
              <Actions x={x} />
            </div>
            <h2>{x.title}</h2>
            <Body x={x} />
            <p className="muted">{x.tags}</p>
            {source && (
              <button
                className="plain textlink"
                onClick={() =>
                  source.kind === "book"
                    ? go(
                        "reader/" +
                          source.id +
                          "/" +
                          (x.chapter || 0) +
                          "/" +
                          (x.offset || 0) +
                          (source.format === "EPUB" && x.at != null
                            ? "/" + x.id
                            : ""),
                      )
                    : openItem(source)
                }
              >
                {source.kind === "book" &&
                  t("К месту в книге · ", "Back to passage · ")}
                {source.title} · {source.author} {x.context}
              </button>
            )}
            {!source && x.author && <p>{x.author}</p>}
            {x.url && /^https?:/.test(x.url) && (
              <a rel="noreferrer" className="textlink" href={x.url}>
                {x.url}
              </a>
            )}
            {related.length > 0 && (
              <section>
                <h3>{t("Связи и обратные ссылки", "Links and backlinks")}</h3>
                {related.map((n, i) => (
                  <Row key={i} x={n} onClick={() => openItem(n)} />
                ))}
              </section>
            )}
            {!!x.history?.length && (
              <details>
                <summary>{t("История изменений", "Version history")}</summary>
                {x.history.map((v, i) => (
                  <div className="line" key={i}>
                    <p>{v}</p>
                    <button
                      className="secondary"
                      onClick={() => modal(kind, { ...x, body: v })}
                    >
                      {t("Открыть", "Open")}
                    </button>
                  </div>
                ))}
              </details>
            )}
          </div>
        ) : (
          <Empty
            action={
              <button
                className="secondary"
                onClick={() => modal(kind, { date: date || day() })}
              >
                {t("Новая запись", "New entry")}
              </button>
            }
          >
            {journal
              ? t(
                  "Что сегодня заставило вас задуматься?",
                  "What made you think today?",
                )
              : t(
                  "Сохраните мысль или выделите отрывок в книге.",
                  "Capture an idea or select a passage in a book.",
                )}
          </Empty>
        )}
      </div>
    </>
  );
}
