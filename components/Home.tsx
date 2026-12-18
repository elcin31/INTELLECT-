import { useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  ArrowRight,
  Pencil,
  BookOpen,
  GraduationCap,
  Feather,
  Layers,
} from "lucide-react";
import { useSpace, Icon, Row } from "./ui";
import {
  go,
  t,
  day,
  minutes,
  dateText,
  modal,
  openItem,
  percent,
} from "@/lib/db";
import { Cover, Shelf } from "./Shelf";
export default function Home() {
  const { all, settings: s } = useSpace();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const books = all.filter((x) => x.kind === "book" && !x.archived);
  const active = books
    .filter((x) => ["1", "4"].includes(x.status || ""))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  const current = active[0];
  const goal = s.goal || 30,
    spent = minutes(all, day(now)),
    progress = percent(spent, goal);
  const hour = now.getHours(),
    greeting =
      hour < 5
        ? t("Доброй ночи", "Good evening")
        : hour < 12
          ? t("Доброе утро", "Good morning")
          : hour < 18
            ? t("Добрый день", "Good afternoon")
            : t("Добрый вечер", "Good evening");
  const notes = all
    .filter((x) => ["note", "concept"].includes(x.kind))
    .slice(0, 3);
  const due = all.filter(
    (x) => x.kind === "card" && (x.due || 0) <= now.getTime(),
  );
  const programs = all.filter((x) => x.kind === "program" && !x.done),
    planned = books.filter((b) => b.status === "0");
  return (
    <div className="home">
      {current ? (
        <section className="resume" aria-labelledby="current-title">
          <div aria-hidden="true">
            <Cover book={current} />
          </div>
          <div className="resume-info">
            <h1 id="current-title">{current.title}</h1>
            {current.author && <p>{current.author}</p>}
            <div className="between">
              <span>
                {current.format === "PDF"
                  ? t("Страница", "Page")
                  : t("Глава", "Chapter")}{" "}
                {(current.chapter ?? 0) + 1}
              </span>
              <span>{current.progress ?? 0}%</span>
            </div>
            <progress
              aria-label={t("Прогресс чтения", "Reading progress")}
              value={current.progress ?? 0}
              max={100}
            />
          </div>
          <button className="primary" onClick={() => openItem(current)}>
            <BookOpen />
            {t("Продолжить чтение", "Continue reading")}
          </button>
        </section>
      ) : (
        <div className="hero">
          <div className="dateline">
            <CalendarDays />
            {dateText(now, { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <h1>
            {greeting}
            {s.title ? ", " + s.title : ""}!
          </h1>
          <p>
            {t(
              "Добавьте свою первую книгу или выберите произведение из подборки.",
              "Add your first book or pick one from the collection.",
            )}
          </p>
          <button className="primary" onClick={() => go("explore/books")}>
            <Plus />
            {t("Выбрать книгу", "Choose a book")}
          </button>
        </div>
      )}
      <div className="dash">
        <div className="maincol">
          {!current && <Shelf />}
          {active.length > 1 && (
            <section className="other-books">
              <h2>{t("Также читаю", "Also reading")}</h2>
              {active.slice(1).map((book) => (
                <Row
                  key={book.id}
                  x={book}
                  onClick={() => openItem(book)}
                  sub={[book.author, (book.progress ?? 0) + "%"]
                    .filter(Boolean)
                    .join(" · ")}
                />
              ))}
            </section>
          )}
          <section className="dashsection">
            <div className="between">
              <h2>{t("Последние заметки", "Recent notes")}</h2>
              <a href="#notes" className="textlink">
                {t("Все заметки", "All notes")}
                <ArrowRight />
              </a>
            </div>
            {notes.length ? (
              notes.map((n) => (
                <Row key={n.id} x={n} onClick={() => openItem(n)} />
              ))
            ) : (
              <button className="capture" onClick={() => modal("note")}>
                <Feather />
                {t(
                  "Запишите мысль, цитату или вопрос…",
                  "Capture a thought, quote or question…",
                )}
                <Plus />
              </button>
            )}
          </section>
          {planned.length > 0 && (
            <section className="dashsection">
              <h2>{t("В планах", "Up next")}</h2>
              {planned.slice(0, 4).map((n) => (
                <Row
                  key={n.id}
                  x={n}
                  onClick={() => openItem(n)}
                  sub={n.author}
                />
              ))}
            </section>
          )}
        </div>
        <div className="rail">
          <section className="goal">
            <div className="between">
              <h2>{t("Цель чтения", "Reading goal")}</h2>
              <Icon
                title={t("Настроить цель", "Edit goal")}
                onClick={() => modal("settings")}
              >
                <Pencil />
              </Icon>
            </div>
            <div className="goalbody">
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(var(--accent) " +
                    progress +
                    "%,var(--line) 0)",
                }}
              >
                <div>
                  <BookOpen />
                </div>
              </div>
              <div>
                <div className="stat">
                  {spent}{" "}
                  <span>
                    / {goal} {t("мин", "min")}
                  </span>
                </div>
                <small>{t("Прочитано сегодня", "Read today")}</small>
              </div>
            </div>
            <div className="week">
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(now);
                d.setDate(now.getDate() - ((now.getDay() + 6) % 7) + i);
                const m = minutes(all, day(d));
                return (
                  <span
                    key={i}
                    title={m + " " + t("мин", "min")}
                    className={day(d) === day(now) ? "today" : ""}
                  >
                    <b
                      style={
                        m >= goal
                          ? { background: "var(--accent)", color: "var(--bg)" }
                          : undefined
                      }
                    >
                      {dateText(d, { weekday: "short" }).slice(0, 2)}
                    </b>
                  </span>
                );
              })}
            </div>
          </section>
          <section className="sideblock">
            <div className="between">
              <h2>{t("Повторение", "Review")}</h2>
              <Layers />
            </div>
            <p>
              {due.length
                ? t("Карточек на сегодня", "Cards due") + " · " + due.length
                : t("Нет карточек на сегодня", "No cards due today")}
            </p>
            <a className="textlink" href="#memory">
              {due.length
                ? t("Начать", "Start")
                : t("К карточкам", "Go to cards")}
              <ArrowRight />
            </a>
          </section>
          <section className="sideblock">
            <div className="between">
              <h2>{t("Академия", "Academy")}</h2>
              <GraduationCap />
            </div>
            {programs.length ? (
              programs.map((n) => (
                <Row key={n.id} x={n} onClick={() => openItem(n)} />
              ))
            ) : (
              <a href="#academy" className="textlink">
                {t("Выбрать программу", "Explore courses")}
                <ArrowRight />
              </a>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
