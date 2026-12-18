import { db, download, t, csv, day, type Entry, kinds } from "./db";
import { markdown, network } from "./knowledge";
const invalid = () =>
  new Error(
    t(
      "Неверные данные или повреждённая копия",
      "Invalid record or damaged backup",
    ),
  );
const validId = (id: unknown) =>
  typeof id === "string" && /^[\w-]{1,150}$/.test(id);
const fields: Record<string, string> = {};
for (const [type, keys] of Object.entries({
  string:
    "id kind title body tags parent target sub date url author year language genre isbn publisher cover format hash collection status started ended cfi color srs module task answer question hypothesis plan argument counter draft conclusion pronunciation example context theme lang interest settings",
  number:
    "created updated rev pages rating chapter offset progress at seconds due score goal",
  boolean: "dirty deleted favorite archived done spoilers",
  array: "history files links",
}))
  for (const k of keys.split(" ")) fields[k] = type;
export function validate(x: Entry) {
  if (
    !x ||
    !validId(x.id) ||
    !kinds.includes(x.kind) ||
    typeof x.title !== "string" ||
    !Number.isFinite(x.updated) ||
    !Number.isFinite(x.created) ||
    !Number.isInteger(x.rev)
  )
    throw invalid();
  for (const [k, v] of Object.entries(x)) {
    if (!Object.hasOwn(fields, k)) throw invalid();
    if (
      fields[k] === "array"
        ? !Array.isArray(v) || v.some((s) => typeof s !== "string")
        : typeof v !== fields[k] ||
          (typeof v === "number" && (!Number.isFinite(v) || Math.abs(v) > 8e15))
    )
      throw invalid();
  }
  if (
    (x.kind === "settings") !== (x.id === "settings") ||
    (x.kind === "book" &&
      !x.deleted &&
      (!["TXT", "PDF", "EPUB", "MD"].includes(x.format || "") ||
        !/^[a-f0-9]{64}$/.test(x.hash || "")))
  )
    throw invalid();
  if (x.settings) {
    const pref = JSON.parse(x.settings);
    if (
      !pref ||
      Object.entries(pref).some(([k, v]) =>
        ["paper", "ink"].includes(k)
          ? typeof v !== "string" || !/^([#][0-9a-f]{6})?$/i.test(v)
          : ["serif", "paged", "justify"].includes(k)
            ? typeof v !== "boolean"
            : !["size", "height", "width", "padding"].includes(k) ||
              typeof v !== "number" ||
              v < 0 ||
              v > 2000,
      )
    )
      throw invalid();
  }
  if (x.srs && !JSON.parse(x.srs)?.due) throw invalid();
  return x;
}
export async function digest(data: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await data.arrayBuffer()),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function backup() {
  const store = db,
    [items, files] = await store.transaction(
      "r",
      store.items,
      store.files,
      () => Promise.all([store.items.toArray(), store.files.toArray()]),
    );
  const referenced = new Set(
    items.filter((x) => !x.deleted).flatMap((x) => [x.id, ...(x.files || [])]),
  );
  const liveFiles = files.filter((f) => referenced.has(f.id));
  const meta = [];
  for (const f of liveFiles)
    meta.push({
      id: f.id,
      name: f.name,
      size: f.data.size,
      type: f.data.type,
      hash: await digest(f.data),
    });
  const manifest = new Blob([
    JSON.stringify({
      version: 1,
      items: items.filter((x) => !x.deleted),
      files: meta,
    }),
  ]);
  if (manifest.size > 128 * 1024 ** 2) throw invalid();
  const header = new DataView(new ArrayBuffer(4));
  header.setUint32(0, manifest.size);
  download(
    "intellect-" + day() + ".intellect",
    new Blob([header, manifest, ...liveFiles.map((f) => f.data)], {
      type: "application/octet-stream",
    }),
  );
}
export async function restore(file: File) {
  const store = db;
  const size = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0);
  if (size > 128 * 1024 ** 2) throw invalid();
  let at = 4 + size;
  const m = JSON.parse(await file.slice(4, at).text());
  if (m.version !== 1 || !Array.isArray(m.items) || !Array.isArray(m.files))
    throw invalid();
  const rows: Entry[] = m.items.map((x: Entry) => ({
    ...validate(x),
    dirty: true,
    rev: 0,
  }));
  const books = new Map(
    rows.filter((r) => r.kind === "book").map((b) => [b.id, b]),
  );
  const attachments = new Set(
    rows.filter((x) => x.kind === "note").flatMap((x) => x.files || []),
  );
  const files: { id: string; data: Blob; name: string }[] = [];
  for (const f of m.files) {
    const book = books.get(f.id);
    if (
      !validId(f.id) ||
      (!book && !attachments.has(f.id)) ||
      typeof f.name !== "string" ||
      typeof f.type !== "string" ||
      !Number.isInteger(f.size) ||
      f.size < 0 ||
      f.size > (book ? 150 * 1024 ** 2 : 8e6) ||
      f.size + at > file.size
    )
      throw invalid();
    const data = file.slice(at, at + f.size, f.type);
    at += f.size;
    if ((await digest(data)) !== f.hash || (book && f.hash !== book.hash))
      throw invalid();
    if (book) {
      const { source } = await import("./formats");
      (await source(data, book.format!)).close();
    }
    files.push({ id: f.id, name: f.name, data });
  }
  if (at !== file.size || db !== store) throw invalid();
  await store.transaction("rw", store.items, store.files, async () => {
    if (
      await store.items
        .filter((x) => !x.deleted && x.kind !== "settings")
        .count()
    )
      throw Error(
        t(
          "Для восстановления нужно пустое пространство. Сохраните имеющиеся данные отдельно.",
          "Restore into an empty workspace. Back up your existing data first.",
        ),
      );
    await store.items.clear();
    await store.files.clear();
    await store.items.bulkAdd(rows);
    await store.files.bulkAdd(files);
  });
}
export function exportRows(rows: Entry[], kind: string) {
  if (kind === "graph") {
    const { nodes, edges } = network(rows);
    download(
      "graph.json",
      JSON.stringify({ nodes, edges }, null, 2),
      "application/json",
    );
    return;
  }
  if (kind === "note" || kind === "journal") {
    download(
      kind + ".md",
      rows
        .filter((r) => r.kind === kind)
        .map((x) => markdown(x, rows))
        .join("\n\n---\n\n"),
    );
    return;
  }
  const fields: (keyof Entry)[] =
    kind === "book"
      ? [
          "title",
          "author",
          "year",
          "isbn",
          "status",
          "progress",
          "tags",
          "collection",
        ]
      : kind === "card"
        ? ["title", "body", "collection", "due"]
        : ["body", "title", "author", "context", "chapter", "url"];
  const list = rows.filter((x) =>
    kind === "quote" ? x.kind === "note" && x.sub === "quote" : x.kind === kind,
  );
  download(
    kind + ".csv",
    csv([
      fields,
      ...list.map((x) => {
        const b = rows.find((y) => y.id === x.parent);
        return fields.map((k) => x[k] ?? b?.[k]);
      }),
    ]),
    "text/csv",
  );
}
