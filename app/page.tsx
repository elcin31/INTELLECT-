"use client";
import { pressFeedback } from "@/components/press";
import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useState,
  type ComponentType,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import {
  Check,
  House,
  LibraryBig,
  NotebookPen,
  GraduationCap,
  UserRound,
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
import {
  Data,
  Dialog,
  Icon,
  positionToast,
  revealFocus,
} from "@/components/ui";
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
    ["explore", t("Поиск", "Search"), Search],
    ["academy", t("Учёба", "Study"), GraduationCap],
    ["profile", t("Профиль", "Profile"), UserRound],
  ] as const;
}
const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 86400000 } },
});
export default function App() {
  useEffect(pressFeedback, []);
  const { route, user, online, modal: mode, message } = ui();
  useLayoutEffect(positionToast, [message]);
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
  const notes = [
    ["notes", t("Записи", "Notes")],
    ["journal", t("Дневник", "Journal")],
    ["encyclopedia", t("Материалы", "Materials")],
    ["graph", t("Карта знаний", "Knowledge map")],
    ["language", t("Словарь", "Vocabulary")],
  ];
  const study = [
    ["academy", t("Программы", "Programs")],
    ["memory", t("Повторение", "Review")],
    ["research", t("Исследования", "Research")],
  ];
  const tabs = notes.some(([k]) => k === section)
    ? notes
    : study.some(([k]) => k === section)
      ? study
      : null;
  const active =
    tabs?.[0][0] ??
    (section === "atlas"
      ? "library"
      : section === "analytics"
        ? "profile"
        : section);

  const link = ([key, name, I]: ReturnType<typeof links>[number]) => (
    <a
      key={key}
      href={"#" + key}
      title={name}
      className={"navitem " + (key === active ? "active" : "")}
      aria-current={key === active ? "page" : undefined}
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
              <nav>{nav.slice(0, 5).map(link)}</nav>
              <div className="foot">
                {link(nav[5])}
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
            <div className="work" onFocusCapture={revealFocus}>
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
                    aria-label={t(
                      "Поиск по моим материалам",
                      "Search my materials",
                    )}
                    aria-keyshortcuts="Control+k Meta+k"
                    onClick={() => modal("search")}
                  >
                    <Search />
                    <span>{t("Мои материалы", "My materials")}</span>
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
                      () => {
                        // A draft may have opened while the worker was activating.
                        if (!ui.getState().modal) location.reload();
                        else setUpdate(null);
                      },
                      { once: true },
                    );
                    update.postMessage("update");
                  }}
                >
                  {t("Новая версия · обновить", "Update available · reload")}
                </button>
              )}
              <main key={user + (section === "explore" ? route : section)}>
                {tabs && (
                  <nav
                    className="topics"
                    aria-label={
                      tabs === notes
                        ? t("Заметки", "Notes")
                        : t("Учёба", "Study")
                    }
                  >
                    {tabs.map(([k, label]) => (
                      <a
                        key={k}
                        href={"#" + k}
                        aria-current={section === k ? "page" : undefined}
                      >
                        {label}
                      </a>
                    ))}
                  </nav>
                )}
                <Page />
              </main>
            </div>
            <nav className="bottom">
              <span
                className="tab-track"
                aria-hidden="true"
                style={{
                  transform:
                    "translateX(" +
                    nav.findIndex(([key]) => key === active) * 100 +
                    "%)",
                  opacity: active === "profile" ? 0 : 1,
                }}
              />
              {nav.slice(0, 5).map(link)}
            </nav>
          </div>
        )}
        {mode === "settings" ? (
          <Dialog title={t("Настройки", "Settings")}>
            <Settings />
          </Dialog>
        ) : Modal ? (
          <Modal key={mode} />
        ) : null}
        <div
          role="status"
          aria-atomic="true"
          className={message ? "toast" : ""}
        >
          {message === t("Сохранено", "Saved") && <Check aria-hidden="true" />}
          {message}
        </div>
      </Data.Provider>
    </QueryClientProvider>
  );
}
