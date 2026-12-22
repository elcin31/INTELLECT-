import Dexie, { type Table } from "dexie";
import { create } from "zustand";
import { type Entry, type Draft, type Kind } from "./model";
export * from "./model";
export class Library extends Dexie {
  items!: Table<Entry, string>;
  conflicts!: Table<Entry, string>;
  files!: Table<{ id: string; data: Blob; name: string }, string>;
  constructor(user: string) {
    super("intellect-" + user);
    this.version(1).stores({
      items: "id,kind,updated,parent,due,hash,[kind+updated]",
      files: "id",
    });
    this.version(2).stores({ conflicts: "id" });
  }
}
export const guest = "device";
export let db = new Library(guest);
export const ui = create<{
  route: string;
  modal: string;
  seed: Partial<Entry>;
  message: string;
  user: string;
  online: boolean;
}>()(() => ({
  route: "home",
  modal: "",
  seed: {},
  message: "",
  user: guest,
  online: true,
}));
export function switchDB(user: string) {
  if (ui.getState().user === user) return;
  db = new Library(user);
  location.hash = "home";
  ui.setState({ user, route: "home", modal: "", seed: {}, message: "" });
}
export const go = (route: string) => {
  location.hash = route;
  ui.setState({ route, modal: "" });
  window.scrollTo(0, 0);
};
export const modal = (modal = "", seed: Partial<Entry> = {}) =>
  ui.setState(modal ? { modal, seed, message: "" } : { modal, seed });
let timer: ReturnType<typeof setTimeout>;
export function toast(message: string, duration = 4600) {
  ui.setState({ message });
  clearTimeout(timer);
  timer = setTimeout(() => ui.setState({ message: "" }), duration);
}
export function fresh(e: Draft): Entry {
  const now = Date.now();
  return {
    ...e,
    id: e.id || crypto.randomUUID(),
    updated: Math.max(now, (e.updated || 0) + 1),
    created: e.created || now,
    rev: e.rev || 0,
    dirty: true,
  };
}
export async function save(e: Draft) {
  const store = db;
  return store.transaction("rw", store.items, async () => {
    const old = e.id ? await store.items.get(e.id) : undefined;
    if (old?.deleted)
      throw Error(t("Запись уже удалена", "Entry already removed"));
    const row = fresh({
      ...old,
      ...e,
      rev: old?.rev ?? 0,
      updated: old?.updated,
    });
    await store.items.put(row);
    return row;
  });
}
export async function patch(id: string, patch: Partial<Entry>) {
  const store = db;
  return store.transaction("rw", store.items, async () => {
    const old = await store.items.get(id);
    if (old && !old.deleted)
      await store.items.put(
        fresh({
          ...old,
          ...patch,
          id: old.id,
          kind: old.kind,
          rev: old.rev,
          updated: old.updated,
        }),
      );
  });
}
export async function remove(x: Entry, ask = true) {
  if (ask && !confirm(t("Удалить запись?", "Delete entry?"))) return false;
  const store = db;
  if (x.kind === "book" && ui.getState().user !== guest && x.rev) {
    const { fileAction } = await import("./sync");
    if (db !== store) return false;
    if (await fileAction(x, "status")) {
      toast(
        t(
          "Сначала удалите облачную копию файла в меню книги",
          "Remove the cloud file in book details first",
        ),
      );
      return false;
    }
  }
  if (db !== store) return false;
  await store.transaction("rw", store.items, store.files, async () => {
    const all = await store.items.toArray();
    const ids = new Set([x.id]);
    for (const r of all)
      if (
        r.parent === x.id &&
        [
          "lesson",
          "source",
          "highlight",
          "bookmark",
          "character",
          "event",
        ].includes(r.kind)
      )
        ids.add(r.id);
    for (const r of all)
      if (
        ids.has(r.id) ||
        (r.kind === "edge" &&
          (ids.has(r.parent || "") || ids.has(r.target || "")))
      ) {
        await store.items.put(
          fresh({
            id: r.id,
            rev: r.rev,
            kind: r.kind,
            title: "",
            deleted: true,
          }),
        );
        await store.files.bulkDelete([r.id, ...(r.files || [])]);
      }
  });
  return true;
}
export const defaultSettings: Entry = {
  kind: "settings",
  id: "settings",
  title: "",
  lang: "ru",
  theme: "paper",
  goal: 30,
  rev: 0,
  created: 0,
  updated: 0,
};
export function configure(changes: Partial<Entry>) {
  return save({
    id: "settings",
    title: changes.title ?? uiName,
    kind: "settings",
    ...changes,
  });
}
let language = "ru",
  uiName = "";
export function setLocale(s: Entry) {
  language = s.lang || "ru";
  uiName = s.title;
}
export const en = () => language === "en";
export const t = (ru: string, english: string) => (en() ? english : ru);
export const dateText = (
  time: number | Date,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) => new Intl.DateTimeFormat(t("ru-RU", "en-US"), options).format(time);
export function download(
  name: string,
  data: string | Blob,
  type = "text/plain",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    typeof data === "string"
      ? new Blob([data], { type: type + ";charset=utf-8" })
      : data,
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export type Space = { all: Entry[]; settings: Entry; id: string };
export function openItem(x: Entry) {
  if (x.kind === "book") go("reader/" + x.id);
  else if (["bookmark", "highlight", "session"].includes(x.kind) && x.parent)
    go("reader/" + x.parent + "/" + (x.chapter || 0) + "/" + (x.offset || 0));
  else if (x.kind === "lesson") go("academy/" + x.parent + "/" + x.id);
  else if (x.kind === "source") go("research/" + x.parent);
  else
    go(
      ((
        {
          note: "notes",
          card: "memory",
          word: "language",
          concept: "encyclopedia",
          program: "academy",
          character: "atlas",
          event: "atlas",
          author: "encyclopedia",
          journal: "journal",
          research: "research",
        } as Partial<Record<Kind, string>>
      )[x.kind] || "notes") +
        "/" +
        x.id,
    );
}
