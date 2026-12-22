import { excerpt, sourceId } from "@/lib/book-study";
import { useActivity } from "./useActivity";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize,
  Search,
  Settings2,
  X,
  History,
  ZoomIn,
  ZoomOut,
  SquarePen,
} from "lucide-react";
import {
  ui,
  db,
  patch,
  day,
  save,
  configure,
  go,
  modal,
  t,
  norm,
  percent,
  toast,
} from "@/lib/db";
import { source, type DocumentSource } from "@/lib/formats";
import { Icon, useSpace, MoreList, Delete } from "./ui";
import type { PDFDocumentProxy } from "pdfjs-dist";
const preferences = {
  size: 21,
  height: 1.75,
  width: 700,
  padding: 24,
  serif: true,
  justify: false,
  paged: false,
  ink: "",
  paper: "",
};
type Loc = { chapter: number; offset: number };
function Thumbnail({ pdf, i }: { pdf: PDFDocumentProxy; i: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let dead = false;
    const c = ref.current!;
    const view = new IntersectionObserver(async (entries) => {
      if (!entries[0].isIntersecting || dead) return;
      view.disconnect();
      const page = await pdf.getPage(i + 1);
      if (dead) return;
      const viewport = page.getViewport({
        scale: Math.min(
          96 / page.getViewport({ scale: 1 }).width,
          160 / page.getViewport({ scale: 1 }).height,
        ),
      });
      c.width = viewport.width;
      c.height = viewport.height;
      await page.render({ canvas: c, viewport }).promise;
    });
    view.observe(c);
    return () => {
      dead = true;
      view.disconnect();
    };
  }, [pdf, i]);
  return <canvas ref={ref} style={{ width: 50 }} />;
}
function rangeAt(el: HTMLElement, start: number, length: number) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const r = document.createRange();
  let n = walker.nextNode(),
    a = start,
    b = start + length,
    started = false;
  while (n) {
    const l = n.textContent?.length || 0;
    if (!started && a <= l) {
      r.setStart(n, Math.max(a, 0));
      started = true;
    }
    if (b <= l) {
      r.setEnd(n, b);
      return r;
    }
    a -= l;
    b -= l;
    n = walker.nextNode();
  }
  return null;
}
export default function Reader() {
  const { all, id, settings: s } = useSpace(),
    book = all.find((x) => x.id === id);
  const parts = ui.getState().route.split("/");
  const [loc, L] = useState<Loc>({
    chapter: Math.max(0, Math.floor(Number(parts[2] ?? book?.chapter) || 0)),
    offset: Math.min(1, Math.max(0, Number(parts[3] ?? book?.offset) || 0)),
  });
  const [doc, D] = useState<DocumentSource>(),
    [openError, E] = useState(""),
    [panel, P] = useState(""),
    [q, Q] = useState(""),
    [hits, H] = useState<(Loc & { text: string })[]>([]),
    [finding, F] = useState(false),
    [zoom, Z] = useState(1),
    [sel, S] = useState<{ body: string; at: number }>(),
    [cfg, C] = useState<typeof preferences>(() => ({
      ...preferences,
      ...JSON.parse(s.settings || "{}"),
    })),
    [progress, R] = useState(book?.progress || 0),
    [past, A] = useState<Loc[]>([]),
    [vw, V] = useState(0);
  const finished = useRef(false),
    viewport = useRef<HTMLDivElement>(null),
    content = useRef<HTMLDivElement>(null),
    pdfBox = useRef<HTMLDivElement>(null),
    pos = useRef(loc.offset),
    pendingNote = useRef<string | undefined>(parts[4]),
    job = useRef(0),
    wasOpen = useRef(false);
  const marks = useMemo(
    () =>
      all.filter(
        (x) => x.parent === id && ["bookmark", "highlight"].includes(x.kind),
      ),
    [all, id],
  );
  const available = !!book;
  const format = book?.format;
  const request = useMemo(() => ({ doc, loc, zoom, vw }), [doc, loc, zoom, vw]);
  const [rendered, setRendered] = useState<{
    request: typeof request;
    text: string;
    error?: string;
  }>();
  const current = rendered?.request === request ? rendered : undefined;
  const error = openError || current?.error;
  const busy = !current || !!error;
  const text = current?.text || "";
  const pdf = doc?.pdf;
  const opt = (changes: Partial<typeof preferences>) => {
    const next = { ...cfg, ...changes };
    C(next);
    configure({ settings: JSON.stringify(next) });
  };
  function jump(chapter: number, offset = 0, remember = true) {
    if (
      !doc ||
      !Number.isInteger(chapter) ||
      chapter < 0 ||
      chapter >= doc.titles.length
    )
      return;
    if (remember)
      A((v) => [
        ...v.slice(-19),
        { chapter: loc.chapter, offset: pos.current },
      ]);
    pos.current = offset;
    L({ chapter, offset });
    P("");
    S(undefined);
  }
  const cancelSearch = useEffectEvent(() => {
    job.current++;
  });
  useEffect(() => {
    let dead = false,
      opened: DocumentSource | undefined;
    const store = db;
    (async () => {
      try {
        const book = available ? await store.items.get(id) : undefined;
        if (!book || book.deleted)
          throw Error(t("Книга не найдена", "Book not found"));
        const file = await store.files.get(id);
        if (!file)
          throw Error(
            t(
              "Файл недоступен. Импортируйте его на этом устройстве.",
              "File unavailable. Import it on this device.",
            ),
          );
        if (dead) return;
        opened = await source(file.data, book.format!);
        if (dead) {
          opened.close();
          return;
        }
        E("");
        D(opened);
        const count = opened.titles.length;
        L((v) =>
          Number.isInteger(v.chapter) && v.chapter >= 0 && v.chapter < count
            ? v
            : { chapter: 0, offset: 0 },
        );
        if (store !== db) return;
        await patch(id, {
          status: ["2", "4"].includes(book.status!) ? book.status : "1",
          started: book.started || day(),
          at: Date.now(),
        });
      } catch (e) {
        if (!dead) E((e as Error).message);
      }
    })();
    // A soft keyboard changes height without reflowing lines. Re-rendering
    // the chapter against that temporary viewport shifts the saved passage.
    let width = window.innerWidth;
    const resize = () => {
      if (width === window.innerWidth) return;
      width = window.innerWidth;
      V(width);
    };
    window.addEventListener("resize", resize);
    return () => {
      dead = true;
      cancelSearch();
      opened?.close();
      window.removeEventListener("resize", resize);
    };
  }, [id, available]);
  useActivity("reading", id, book?.title ?? "", !!doc && !!book && !error);
  useEffect(() => {
    if (!doc || !viewport.current) return;
    let dead = false,
      cancel = () => {};

    const el = viewport.current;
    (async () => {
      try {
        if (pdf) {
          const [page, lib] = await Promise.all([
            pdf.getPage(loc.chapter + 1),
            import("pdfjs-dist"),
          ]);
          if (dead) return;
          const view = page.getViewport({ scale: 1 }),
            scale = Math.min(1.7, (el.clientWidth - 26) / view.width) * zoom;
          const v = page.getViewport({
            scale: Math.min(scale, 4200 / Math.max(view.width, view.height)),
          });
          const box = pdfBox.current!,
            canvas = document.createElement("canvas"),
            layer = document.createElement("div");
          const pixel = Math.min(
            window.devicePixelRatio,
            2,
            4600 / Math.max(v.width, v.height),
          );
          canvas.width = Math.ceil(v.width * pixel);
          canvas.height = Math.ceil(v.height * pixel);
          canvas.style.width = "100%";
          canvas.style.height = "100%";
          box.style.width = v.width + "px";
          box.style.height = v.height + "px";
          box.style.setProperty("--total-scale-factor", String(v.scale));
          layer.className = "textLayer";
          box.replaceChildren(canvas, layer);
          const task = page.render({
            canvas,
            viewport: v,
            transform: [pixel, 0, 0, pixel, 0, 0],
          });
          const tl = new lib.TextLayer({
            textContentSource: page.streamTextContent(),
            container: layer,
            viewport: v,
          });
          cancel = () => {
            task.cancel();
            tl.cancel();
            page.cleanup();
          };
          await Promise.all([task.promise, tl.render()]);
          if (!dead) setRendered({ request, text: layer.textContent || "" });
        } else {
          const body = await doc.read(loc.chapter);
          if (!dead) {
            if (
              format === "EPUB" &&
              !wasOpen.current &&
              !body &&
              loc.chapter === 0 &&
              doc.titles.length > 1
            ) {
              wasOpen.current = true;
              pos.current = 0;
              L({ chapter: 1, offset: 0 });
              return;
            }
            setRendered({ request, text: body });
          }
        }
      } catch {
        if (!dead)
          setRendered({
            request,
            text: "",
            error: t(
              "Не удалось открыть раздел. Проверьте файл.",
              "Could not display section. Check the file.",
            ),
          });
      }
    })();
    return () => {
      dead = true;
      cancel();
    };
  }, [request, doc, loc, zoom, pdf, format]);
  // Consume the link once. Later reflows and chapter changes follow normal reading progress.
  const revealPassage = useEffectEvent((viewport: HTMLElement) => {
    const noteId = pendingNote.current;
    pendingNote.current = undefined;
    if (!noteId || format !== "EPUB" || !content.current) return;
    const note = all.find(
      (x) =>
        x.id === noteId &&
        (x.kind === "note" || x.kind === "highlight") &&
        sourceId(x) === id,
    );
    if (!note || note.chapter !== loc.chapter || note.at == null) return;

    // Selection offsets count UTF-16 units in this chapter's rendered text.
    // Never search elsewhere for an edited note or a repeated phrase.
    const { at } = note;
    const body = excerpt(note);
    const range =
      Number.isSafeInteger(at) &&
      at >= 0 &&
      body?.trim() &&
      text.startsWith(body, at)
        ? rangeAt(content.current, at, body.length)
        : null;
    if (!range) {
      toast(
        t(
          "Фрагмент не совпал. Открыто примерное место в главе.",
          "Passage not matched. Showing the approximate location.",
        ),
      );
      return;
    }
    const box = viewport.getBoundingClientRect();
    const rect = range.getBoundingClientRect();
    if (rect.height && (rect.top < box.top || rect.bottom > box.bottom)) {
      viewport.scrollTop +=
        rect.top - box.top - Math.max(0, (box.height - rect.height) / 2);
    }
  });
  useEffect(() => {
    if (!doc || busy || error) return;
    const el = viewport.current!;
    const owner = db;
    let ready = false,
      w = 0;
    const track = () => {
      if (!ready) return;
      const max = el.scrollHeight - el.clientHeight,
        offset = max > 0 ? el.scrollTop / max : 0;
      pos.current = Math.max(0, Math.min(1, offset));
      const p = percent(
        loc.chapter + (pdf ? 1 : pos.current),
        doc.titles.length,
      );
      R(p);
    };
    const persist = () => {
      if (!ready || owner !== db || finished.current) return;
      // Save the offset measured at scroll time, even if a dialog resized
      // the visible viewport during the debounce interval.
      patch(id, {
        chapter: loc.chapter,
        offset: pos.current,
        progress: percent(
          loc.chapter + (pdf ? 1 : pos.current),
          doc.titles.length,
        ),
        at: Date.now(),
      });
    };
    let lastOffset: number | undefined;
    const scroll = () => {
      if (!ready) return;
      track();
      clearTimeout(w);
      lastOffset = pos.current;
      w = window.setTimeout(() => {
        lastOffset = undefined;
        persist();
      }, 180);
    };
    let frame = 0,
      stopped = false;
    const initial = pos.current;
    void el.offsetHeight;
    // Wait for the text to have its final line breaks before restoring a fractional offset.
    void document.fonts.ready.then(() => {
      if (!stopped)
        frame = requestAnimationFrame(() => {
          el.scrollTop = initial * (el.scrollHeight - el.clientHeight);
          if (pendingNote.current) revealPassage(el);
          ready = true;
          el.dataset.ready = "true";
          track();
          persist();
        });
    });
    el.addEventListener("scroll", scroll);
    window.addEventListener("pagehide", persist);
    return () => {
      stopped = true;
      delete el.dataset.ready;
      if (lastOffset !== undefined && owner === db && !finished.current)
        void patch(id, {
          chapter: loc.chapter,
          offset: lastOffset,
          progress: percent(
            loc.chapter + (pdf ? 1 : lastOffset),
            doc.titles.length,
          ),
          at: Date.now(),
        });
      cancelAnimationFrame(frame);
      clearTimeout(w);
      el.removeEventListener("scroll", scroll);
      window.removeEventListener("pagehide", persist);
    };
  }, [doc, loc, busy, error, cfg, zoom, vw, id, pdf]);
  useEffect(() => {
    if (busy || !CSS.highlights) return;
    const el = pdf
      ? pdfBox.current?.querySelector<HTMLElement>(".textLayer")
      : content.current;
    if (!el) return;
    const colors = ["gold", "green", "rose"];
    for (const color of colors) {
      const ranges = marks
        .filter(
          (m) =>
            m.kind === "highlight" &&
            m.chapter === loc.chapter &&
            m.color === color,
        )
        .map((m) => rangeAt(el, m.at || 0, m.body?.length || 0))
        .filter((r) => !!r);
      CSS.highlights.set(color, new Highlight(...ranges));
    }
    return () => colors.forEach((c) => CSS.highlights.delete(c));
  }, [marks, busy, loc, text, pdf]);
  const pick = useEffectEvent(() => {
    const s = window.getSelection(),
      el = pdf ? pdfBox.current?.querySelector(".textLayer") : content.current;
    if (
      !s?.rangeCount ||
      s.isCollapsed ||
      !el ||
      !el.contains(s.anchorNode) ||
      !el.contains(s.focusNode)
    ) {
      S(undefined);
      return;
    }
    const r = s.getRangeAt(0),
      before = document.createRange();
    before.selectNodeContents(el);
    before.setEnd(r.startContainer, r.startOffset);
    if (r.toString().length > 0)
      S({ body: r.toString().slice(0, 20000), at: before.toString().length });
  });
  useEffect(() => {
    const listener = () => pick();
    document.addEventListener("selectionchange", listener);
    return () => document.removeEventListener("selectionchange", listener);
  }, []);
  async function find() {
    if (!q.trim() || !doc) return;
    const key = ++job.current;
    H([]);
    F(true);
    try {
      const results = [];
      for (let i = 0; i < doc.titles.length && results.length < 100; i++) {
        if (key !== job.current) return;
        const body = await doc.read(i),
          lower = norm(body);
        let j = lower.indexOf(norm(q));
        while (j !== -1 && results.length < 100) {
          results.push({
            chapter: i,
            offset: j / body.length,
            text: body.slice(Math.max(0, j - 32), j + q.length + 54),
          });
          j = lower.indexOf(norm(q), j + q.length);
        }
        H([...results]);
      }
    } finally {
      if (key === job.current) F(false);
    }
  }
  function turn(dir: number) {
    const el = viewport.current!;
    if (
      !pdf &&
      cfg.paged &&
      (dir === 1
        ? el.scrollTop + el.clientHeight < el.scrollHeight - 3
        : el.scrollTop > 1)
    ) {
      el.scrollBy(0, dir * (el.clientHeight - 55));
      return;
    }
    if (dir === 1 && loc.chapter === doc!.titles.length - 1) {
      finished.current = true;
      patch(id, { status: "2", progress: 100, ended: day() }).then(() =>
        go("library"),
      );
      return;
    }
    jump(loc.chapter + dir, dir === -1 && cfg.paged ? 1 : 0);
  }
  const navigate = useEffectEvent(turn);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!doc || panel || ui.getState().modal || busy) return;
      if (e.key === "ArrowRight") navigate(1);
      if (e.key === "ArrowLeft") navigate(-1);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [doc, busy, panel]);
  const toggle = (v: string) => P(v === panel ? "" : v);
  const title = doc?.titles[loc.chapter] || "";
  const anchor = () => ({
    parent: id,
    cfi: doc?.cfi?.(loc.chapter),
    author: book?.author,
    chapter: loc.chapter,
    offset: pos.current,
    context: title,
    ...sel,
  });
  return (
    <div
      className="reader"
      style={{
        background: cfg.paper || undefined,
        color: cfg.ink || undefined,
      }}
    >
      <div className="readerbar">
        <Icon
          title={t("В библиотеку", "Library")}
          onClick={() => go("library")}
        >
          <ArrowLeft />
        </Icon>
        <strong className="grow truncate">{book?.title}</strong>
        <Icon title={t("Содержание", "Contents")} onClick={() => toggle("toc")}>
          <List />
        </Icon>
        <Icon
          title={t("Поиск в книге", "Find in book")}
          onClick={() => toggle("find")}
        >
          <Search />
        </Icon>
        <Icon
          title={t("Закладка", "Bookmark")}
          onClick={async () => {
            await save({ ...anchor(), kind: "bookmark", title });
            toast(t("Закладка добавлена", "Bookmark saved"));
          }}
        >
          <Bookmark />
        </Icon>
        <Icon
          title={t("Настройки чтения", "Reading settings")}
          onClick={() => toggle("settings")}
        >
          <Settings2 />
        </Icon>
        <Icon
          title={t("Заметка", "Note")}
          onClick={() => modal("note", anchor())}
        >
          <SquarePen />
        </Icon>
      </div>
      <div
        className="readscroll"
        role="region"
        aria-label={t("Текст книги", "Book text")}
        tabIndex={0}
        ref={viewport}
        style={{ overflowY: cfg.paged && !pdf ? "hidden" : "auto" }}
      >
        {(busy || error) && (
          <p className="empty">
            {error || t("Открываем книгу…", "Opening book…")}
          </p>
        )}
        {pdf ? (
          <div ref={pdfBox} className="pdf" />
        ) : (
          !busy && (
            <article
              style={{
                fontSize: cfg.size,
                lineHeight: cfg.height,
                maxWidth: cfg.width + cfg.padding * 2,
                paddingInline: cfg.padding,
                fontFamily: cfg.serif ? "var(--serif)" : "var(--sans)",
                textAlign: cfg.justify ? "justify" : "start",
              }}
            >
              {!text.startsWith(title) && <h2>{title}</h2>}
              <div ref={content}>{text}</div>
            </article>
          )
        )}
        {!busy && !text && (
          <p className="empty">
            {t(
              "Нет текстового слоя. Поиск и выделение недоступны.",
              "No text layer. Search and selection unavailable.",
            )}
          </p>
        )}
      </div>
      {panel && (
        <div className="drawer stack">
          <div className="between">
            <h2>
              {panel === "toc"
                ? t("Содержание", "Contents")
                : panel === "find"
                  ? t("Поиск", "Find")
                  : t("Чтение", "Reading")}
            </h2>
            <Icon title={t("Закрыть", "Close")} onClick={() => P("")}>
              <X />
            </Icon>
          </div>
          {panel === "toc" && (
            <>
              {marks.map((m) => (
                <div key={m.id} className="row">
                  <button
                    className="grow plain"
                    onClick={() => jump(m.chapter || 0, m.offset)}
                  >
                    <Bookmark />
                    {m.body?.slice(0, 75) || m.title}
                  </button>
                  <Delete entry={m} after={() => {}} />
                </div>
              ))}
              <hr />
              <MoreList
                items={(doc?.titles || []).map((name, i) => ({ name, i }))}
                render={({ name, i }) => (
                  <button
                    className={"row " + (loc.chapter === i ? "active" : "")}
                    key={i}
                    onClick={() => jump(i)}
                  >
                    {pdf && <Thumbnail pdf={pdf} i={i} />}
                    {name}
                  </button>
                )}
              />
            </>
          )}
          {panel === "find" && (
            <>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  find();
                }}
              >
                <input
                  autoFocus
                  type="search"
                  value={q}
                  aria-label={t("Поиск", "Find")}
                  onChange={(e) => Q(e.target.value)}
                />
                <button className="primary">
                  <Search aria-label={t("Найти", "Search")} />
                </button>
              </form>
              <small>
                {finding
                  ? "…"
                  : t("Совпадения", "Matches") + " · " + hits.length}
              </small>
              {hits.map((h, i) => (
                <button
                  className="plain"
                  key={i}
                  onClick={() => jump(h.chapter, h.offset)}
                >
                  <small>{doc?.titles[h.chapter]}</small>
                  {h.text}
                </button>
              ))}
            </>
          )}
          {panel === "settings" && (
            <>
              {pdf ? (
                <div className="row">
                  <Icon title="−" onClick={() => Z(Math.max(0.5, zoom - 0.2))}>
                    <ZoomOut />
                  </Icon>
                  {Math.round(zoom * 100)}%
                  <Icon title="+" onClick={() => Z(Math.min(4, zoom + 0.2))}>
                    <ZoomIn />
                  </Icon>
                </div>
              ) : (
                <>
                  {(
                    [
                      ["size", t("Размер", "Size"), 15, 36, 1],
                      ["height", t("Интервал", "Spacing"), 1.2, 2.4, 0.1],
                      ["width", t("Ширина", "Width"), 340, 970, 10],
                      ["padding", t("Поля", "Margins"), 8, 75, 1],
                    ] as const
                  ).map(([k, name, min, max, step]) => (
                    <label key={k}>
                      {name} · {cfg[k]}
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={cfg[k]}
                        onChange={(e) => opt({ [k]: +e.target.value })}
                      />
                    </label>
                  ))}
                  <button
                    className="secondary"
                    onClick={() => opt({ serif: !cfg.serif })}
                  >
                    {cfg.serif ? "Literata" : "Golos Text"}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => opt({ justify: !cfg.justify })}
                  >
                    {cfg.justify
                      ? t("По ширине", "Justified")
                      : t("По левому краю", "Left aligned")}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => opt({ paged: !cfg.paged })}
                  >
                    {cfg.paged
                      ? t("По страницам", "Paginated")
                      : t("Прокрутка", "Scrolling")}
                  </button>
                  <div className="between">
                    {(["ink", "paper"] as const).map((k) => (
                      <label key={k}>
                        {k === "ink" ? t("Текст", "Text") : t("Фон", "Page")}
                        <input
                          type="color"
                          value={
                            cfg[k] || (k === "ink" ? "#202421" : "#f5f2e9")
                          }
                          onChange={(e) => opt({ [k]: e.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                </>
              )}
              <div className="row wrap">
                {["paper", "light", "dark"].map((theme, i) => (
                  <button
                    key={theme}
                    className="chip"
                    onClick={() => {
                      opt({ ink: "", paper: "" });
                      configure({ theme });
                    }}
                  >
                    {
                      [
                        t("Бумага", "Paper"),
                        t("Светлая", "Light"),
                        t("Тёмная", "Dark"),
                      ][i]
                    }
                  </button>
                ))}
              </div>
              {document.fullscreenEnabled && (
                <button
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                  }
                >
                  <Maximize />
                  {t("Полный экран", "Full screen")}
                </button>
              )}
              <button onClick={() => opt(preferences)}>
                {t("Сбросить", "Reset")}
              </button>
            </>
          )}
        </div>
      )}
      {sel && (
        <div
          className="selection row wrap"
          onMouseDown={(e) => e.preventDefault()}
        >
          {["gold", "green", "rose"].map((color) => (
            <button
              key={color}
              aria-label={t("Выделить", "Highlight") + " " + color}
              style={{
                background:
                  color === "gold"
                    ? "#f1d17a"
                    : color === "green"
                      ? "#9ad2a7"
                      : "#f8a6ac",
              }}
              onClick={() => {
                save({ ...anchor(), kind: "highlight", color, title });
                window.getSelection()?.removeAllRanges();
              }}
            />
          ))}
          {/^[a-zA-Z'-]{1,60}$/.test(sel.body.trim()) && (
            <button
              onClick={() => {
                modal("definition", {
                  title: sel.body.trim(),
                  ...anchor(),
                  context: text.slice(
                    Math.max(0, sel.at - 55),
                    sel.at + sel.body.length + 55,
                  ),
                });
                S(undefined);
              }}
            >
              {t("Определение", "Define")}
            </button>
          )}
          {[
            ["note", t("Цитата", "Quote")],
            ["note", t("Заметка", "Note")],
            ["card", t("Карточка", "Card")],
            ["word", t("Словарь", "Vocabulary")],
            ["concept", t("Концепция", "Concept")],
            ["source", t("Исследование", "Research")],
          ].map(([mode, label], i) => (
            <button
              key={i}
              onClick={() => {
                modal(mode, {
                  ...anchor(),
                  title: i === 0 ? book?.title : i === 3 ? sel.body : "",
                  sub: i === 0 ? "quote" : undefined,
                  // Keep the source passage separate from editable commentary.
                  ...(mode === "note" ? { example: sel.body } : {}),
                  context:
                    i === 3
                      ? text.slice(
                          Math.max(0, sel.at - 55),
                          sel.at + sel.body.length + 55,
                        )
                      : title,
                });
                S(undefined);
              }}
            >
              {label}
            </button>
          ))}
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(sel.body);
              S(undefined);
            }}
          >
            {t("Копировать", "Copy")}
          </button>
        </div>
      )}
      <div className="readerbar">
        <Icon
          title={t("История", "History")}
          disabled={!past.length}
          onClick={() => {
            const l = past.at(-1)!;
            A(past.slice(0, -1));
            jump(l.chapter, l.offset, false);
          }}
        >
          <History />
        </Icon>
        <Icon
          title={t("Назад", "Back")}
          disabled={!loc.chapter && !cfg.paged}
          onClick={() => turn(-1)}
        >
          <ChevronLeft />
        </Icon>
        <button className="grow" onClick={() => toggle("toc")}>
          <span className="truncate">{title}</span> · {loc.chapter + 1}/
          {doc?.titles.length ?? "…"}
        </button>
        <span>{progress}%</span>
        <Icon
          title={
            loc.chapter === (doc?.titles.length || 0) - 1
              ? t("Завершить", "Finish")
              : t("Далее", "Next")
          }
          disabled={!doc || busy}
          onClick={() => turn(1)}
        >
          <ChevronRight />
        </Icon>
      </div>
    </div>
  );
}
