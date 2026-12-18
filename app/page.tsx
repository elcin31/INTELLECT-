"use client";
import Image from "next/image";
import { useEffect, useState, type ComponentType } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import {
  Compass,
  House,
  LibraryBig,
  NotebookPen,
  Network,
  Landmark,
  GraduationCap,
  Microscope,
  Layers,
  ChartNoAxesColumn,
  UserRound,
  BookOpenText,
  Languages,
  UsersRound,
  Search,
  SquarePen,
  Sun,
  Moon,
  PanelLeft,
  WifiOff,
  Settings2,
} from "lucide-react";
import {
  db,
  ui,
  t,
  defaultSettings,
  setLocale,
  go,
  configure,
  modal,
  toast,
  guest,
} from "@/lib/db";
import SearchDialog from "@/components/Search";
import Home from "@/components/Home";
import { Data, Dialog, Icon } from "@/components/ui";
const Settings = dynamic(() =>
  import("@/components/Profile").then((m) => m.Settings),
);
const pages: Record<string, ComponentType> = {
  analytics: dynamic(() => import("@/components/Analytics")),
  journal: dynamic(() => import("@/components/Notes")),
  research: dynamic(() => import("@/components/Research")),
  language: dynamic(() => import("@/components/Memory")),
  memory: dynamic(() => import("@/components/Memory")),
  explore: dynamic(() => import("@/components/Explore")),
  academy: dynamic(() => import("@/components/Academy")),
  atlas: dynamic(() => import("@/components/Atlas")),
  encyclopedia: dynamic(() => import("@/components/Encyclopedia")),
  graph: dynamic(() => import("@/components/Graph")),
  notes: dynamic(() => import("@/components/Notes")),
  reader: dynamic(() => import("@/components/Reader")),
  profile: dynamic(() => import("@/components/Profile")),
  home: Home,
  library: dynamic(() => import("@/components/Library")),
};
const dialogs: Record<string, ComponentType> = {
  source: dynamic(() => import("@/components/Editor")),
  research: dynamic(() => import("@/components/Editor")),
  journal: dynamic(() => import("@/components/Editor")),
  word: dynamic(() => import("@/components/Editor")),
  card: dynamic(() => import("@/components/Editor")),
  lesson: dynamic(() => import("@/components/Editor")),
  program: dynamic(() => import("@/components/Editor")),
  author: dynamic(() => import("@/components/Editor")),
  event: dynamic(() => import("@/components/Editor")),
  character: dynamic(() => import("@/components/Editor")),
  catalog: dynamic(() => import("@/components/Catalog")),
  definition: dynamic(() =>
    import("@/components/Explore").then((m) => m.Definition),
  ),
  search: SearchDialog,
  edge: dynamic(() => import("@/components/Editor")),
  concept: dynamic(() => import("@/components/Editor")),
  note: dynamic(() => import("@/components/Editor")),
  import: dynamic(() => import("@/components/Library").then((m) => m.Importer)),
  book: dynamic(() => import("@/components/Library").then((m) => m.BookInfo)),
};
function links() {
  return [
    ["home", t("Главная", "Home"), House],
    ["library", t("Библиотека", "Library"), LibraryBig],
    ["notes", t("Заметки", "Notes"), NotebookPen],
    ["graph", t("Карта знаний", "Knowledge map"), Network],
    ["encyclopedia", t("Энциклопедия", "Encyclopedia"), Landmark],
    ["academy", t("Академия", "Academy"), GraduationCap],
    ["research", t("Исследования", "Research"), Microscope],
    ["memory", t("Повторение", "Review"), Layers],
    ["language", t("Словарь", "Vocabulary"), Languages],
    ["atlas", t("Персонажи", "Characters"), UsersRound],
    ["journal", t("Дневник", "Journal"), BookOpenText],
    ["analytics", t("Аналитика", "Analytics"), ChartNoAxesColumn],
    ["explore", t("Открытия", "Explore"), Compass],
    ["profile", t("Профиль", "Profile"), UserRound],
  ] as const;
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 86400000 } },
});
export default function App() {
  const { route, user, online, modal: mode, message } = ui();
  const [collapsed, collapse] = useState(false);
  const [update, setUpdate] = useState<ServiceWorker | null>(null);
  const data = useLiveQuery(
    async () => ({
      user,
      items: (await db.items.orderBy("updated").reverse().toArray()).filter(
        (x) => !x.deleted,
      ),
    }),
    [user],
  );
  useEffect(() => {
    const route = () =>
      ui.setState({ route: location.hash.slice(1) || "home", modal: "" });
    const network = () => ui.setState({ online: navigator.onLine });
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["k", "K", "л", "Л"].includes(e.key)) {
        e.preventDefault();
        modal("search");
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        ["j", "J", "о", "О"].includes(e.key)
      ) {
        e.preventDefault();
        modal("note");
      }
    };
    const failure = (e: PromiseRejectionEvent) =>
      toast(
        e.reason?.name === "QuotaExceededError"
          ? t(
              "Недостаточно места. Создайте резервную копию.",
              "Storage full. Back up your data.",
            )
          : t(
              "Операция не выполнена. Проверьте данные и соединение.",
              "Operation failed. Check your data and connection.",
            ),
      );
    route();
    network();
    let dead = false,
      stop: (() => void) | undefined;
    if (process.env.NEXT_PUBLIC_SUPABASE_URL)
      void import("@/lib/auth").then(({ watchAuth }) => {
        if (dead) return;
        const auth = watchAuth();
        stop = () => auth?.unsubscribe();
      });
    window.addEventListener("keydown", keys);
    window.addEventListener("hashchange", route);
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    window.addEventListener("unhandledrejection", failure);
    const install = setTimeout(() => {
      if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
        navigator.serviceWorker
          .register("/sw.js", { updateViaCache: "none" })
          .then((reg) => {
            if (reg.waiting) setUpdate(reg.waiting);
            reg.onupdatefound = () => {
              const worker = reg.installing;
              if (worker)
                worker.onstatechange = () => {
                  if (
                    worker.state === "installed" &&
                    navigator.serviceWorker.controller
                  )
                    setUpdate(worker);
                };
            };
          })
          .catch(() =>
            toast(
              t("Не удалось подготовить офлайн-режим", "Offline setup failed"),
            ),
          );
    }, 2300);
    return () => {
      dead = true;
      stop?.();
      clearTimeout(install);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("hashchange", route);
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      window.removeEventListener("unhandledrejection", failure);
    };
  }, []);
  useEffect(() => {
    client.clear();
    if (user === guest) return;
    let off: (() => void) | undefined,
      dead = false;
    void import("@/lib/sync").then((m) => {
      if (!dead) off = m.autoSync();
    });
    return () => {
      dead = true;
      off?.();
    };
  }, [user]);
  const settings =
    data?.items.find((i) => i.kind === "settings") ?? defaultSettings;
  setLocale(settings);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || "paper";
    document.documentElement.lang = settings.lang || "ru";
  }, [settings]);
  if (!data || user !== data.user)
    return (
      <div className="loading">
        <Image
          unoptimized
          loading="eager"
          src="/mark.svg"
          height="56"
          width="56"
          alt="INTELLECT"
        />
      </div>
    );
  const [section, id = ""] = route.split("/");
  const Page = Object.hasOwn(pages, section) ? pages[section] : pages.home,
    Modal = Object.hasOwn(dialogs, mode) ? dialogs[mode] : null;
  const nav = links();
  const link = ([key, name, I]: ReturnType<typeof links>[number]) => (
    <a
      key={key}
      href={"#" + key}
      title={name}
      className={"navitem " + (key === section ? "active" : "")}
      aria-current={key === section ? "page" : undefined}
      onClick={() => modal()}
    >
      <I />
      <span>{name}</span>
    </a>
  );
  const logo = (
    <a href="#home" className="logo" aria-label="INTELLECT">
      <Image
        unoptimized
        loading="eager"
        src="/mark.svg"
        height="38"
        width="38"
        alt=""
      />
      <span>INTELLECT</span>
    </a>
  );
  return (
    <QueryClientProvider client={client}>
      <Data.Provider value={{ all: data.items, id, settings }}>
        {section === "reader" ? (
          <Page key={user + id} />
        ) : (
          <div className={"shell " + (collapsed ? "compact" : "")}>
            <aside>
              {logo}
              <nav>
                {nav.slice(0, 4).map(link)}
                <hr />
                {nav.slice(4, 8).map(link)}
                <hr />
                {nav.slice(8, 13).map(link)}
              </nav>
              <div className="foot">
                {link(nav[13])}
                <button
                  className="navitem"
                  onClick={() => modal("settings")}
                  title={t("Настройки", "Settings")}
                >
                  <Settings2 />
                  <span>{t("Настройки", "Settings")}</span>
                </button>
              </div>
            </aside>
            <div className="work">
              <header className="bar">
                <div className="row">
                  <span className="wide">
                    <Icon
                      title={t("Меню", "Menu")}
                      onClick={() => collapse(!collapsed)}
                    >
                      <PanelLeft />
                    </Icon>
                  </span>
                  <span className="narrow">{logo}</span>
                  <button
                    className="search"
                    title={t("Поиск по пространству", "Search workspace")}
                    aria-keyshortcuts="Control+k Meta+k"
                    onClick={() => modal("search")}
                  >
                    <Search />
                    <span>
                      {t("Поиск по пространству", "Search workspace")}
                    </span>
                    <kbd>Ctrl K</kbd>
                  </button>
                </div>
                <div className="row tools">
                  {!online && <WifiOff aria-label={t("Без сети", "Offline")} />}
                  <button
                    className="quick"
                    onClick={() => modal("note")}
                    aria-label={t("Быстрая заметка", "Quick note")}
                  >
                    <SquarePen />
                    <span>{t("Быстрая заметка", "Quick note")}</span>
                  </button>
                  <i />
                  <Icon
                    title={t("Сменить тему", "Change theme")}
                    onClick={() =>
                      configure({
                        theme:
                          settings.theme === "dark"
                            ? "light"
                            : settings.theme === "light"
                              ? "paper"
                              : "dark",
                      })
                    }
                  >
                    {settings.theme === "dark" ? <Moon /> : <Sun />}
                  </Icon>
                  <button
                    className="avatar"
                    onClick={() => go("profile")}
                    aria-label={t("Мой профиль", "My account")}
                  >
                    {settings.title.slice(0, 1).toUpperCase() || <UserRound />}
                  </button>
                </div>
              </header>
              {update && (
                <button
                  className="secondary"
                  onClick={() => {
                    navigator.serviceWorker.addEventListener(
                      "controllerchange",
                      () => location.reload(),
                      { once: true },
                    );
                    update.postMessage("update");
                  }}
                >
                  {t("Новая версия · обновить", "Update available · reload")}
                </button>
              )}
              <main key={user + section}>
                <Page />
              </main>
            </div>
            <nav className="bottom">
              {nav.slice(0, 2).map(link)}
              <button
                className={
                  "navitem " +
                  (!["home", "library", "academy", "profile"].includes(section)
                    ? "active"
                    : "")
                }
                onClick={() => modal("menu")}
              >
                <Network />
                {t("Знания", "Knowledge")}
              </button>
              {link(nav[5])}
              {link(nav[13])}
            </nav>
          </div>
        )}
        {mode === "settings" ? (
          <Dialog title={t("Настройки", "Settings")}>
            <Settings />
          </Dialog>
        ) : mode === "menu" ? (
          <Dialog title={t("Знания", "Knowledge")}>
            <nav className="menulist">
              {nav
                .slice(2, 13)
                .filter((n) => n[0] !== "academy")
                .map(link)}
            </nav>
          </Dialog>
        ) : Modal ? (
          <Modal key={mode} />
        ) : null}
        <div role="status" className={message ? "toast" : ""}>
          {message}
        </div>
      </Data.Provider>
    </QueryClientProvider>
  );
}
