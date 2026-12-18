import { useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { t, day, dateText, openItem, type Entry } from "@/lib/db";
import { network } from "@/lib/knowledge";
import { Header, Row, useSpace, Panel } from "./ui";
function Stat({ name, value }: { name: string; value: string | number }) {
  return (
    <div className="line">
      <span className="grow">{name}</span>
      <b>{value}</b>
    </div>
  );
}
function distribution(rows: Entry[], key: keyof Entry) {
  const counts = new Map<string, number>();
  for (const x of rows) {
    const val = String(x[key] || "—");
    counts.set(val, 1 + (counts.get(val) || 0));
  }
  return Array.from(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => <Stat key={name} name={name} value={value} />);
}
export default function Analytics() {
  const { all, settings } = useSpace(),
    [months, set] = useState(false);
  const by = (kind: string) => all.filter((x) => x.kind === kind);
  const sessions = by("session"),
    reading = sessions.filter((x) => x.sub !== "learning"),
    books = by("book"),
    lessons = by("lesson"),
    reviews = by("review");
  if (
    !sessions.length &&
    !reviews.length &&
    !books.length &&
    !lessons.length &&
    !by("note").length &&
    !by("concept").length
  )
    return (
      <>
        <Header back="profile" title={t("Аналитика", "Analytics")} />
        <p>
          {t(
            "Откройте книгу, пройдите урок или повторите карточку. Здесь появится история занятий.",
            "Read a book, study a lesson or review a card to start tracking activity.",
          )}
        </p>
      </>
    );
  const seconds = (list: Entry[]) =>
      list.reduce((v, n) => v + (n.seconds || 0), 0),
    min = t(" мин", " min"),
    time = (list: Entry[]) => Math.floor(seconds(list) / 60) + min;
  const activity = new Map<
    string,
    { read: number; learn: number; reviews: number }
  >();
  for (const x of [...sessions, ...reviews]) {
    const d = x.date || day(new Date(x.created));
    for (const key of [d, d.slice(0, 7)]) {
      const a = activity.get(key) || { read: 0, learn: 0, reviews: 0 };
      if (x.kind === "review") a.reviews++;
      else if (x.sub === "learning") a.learn += x.seconds || 0;
      else a.read += x.seconds || 0;
      activity.set(key, a);
    }
  }
  function series(size: number, monthly = false) {
    return Array.from({ length: size }, (_, i) => {
      const d = new Date();
      if (monthly) {
        d.setDate(1);
        d.setMonth(d.getMonth() - size + i + 1);
      } else d.setDate(d.getDate() - size + i + 1);
      const key = day(d).slice(0, monthly ? 7 : 10),
        a = activity.get(key);
      return {
        key,
        label: dateText(
          d,
          monthly ? { month: "short" } : { day: "numeric", month: "short" },
        ),
        read: Math.round((a?.read || 0) / 6) / 10,
        learn: Math.round((a?.learn || 0) / 6) / 10,
        reviews: a?.reviews || 0,
      };
    });
  }
  const { edges, nodes } = network(all),
    degree = new Map<string, number>();
  for (const e of edges)
    for (const id of [e.parent!, e.target!])
      degree.set(id, (degree.get(id) || 0) + 1);
  const popular = by("concept")
    .filter((x) => degree.has(x.id))
    .sort((a, b) => degree.get(b.id)! - degree.get(a.id)!);
  const chart = series(months ? 12 : 14, months),
    goal = settings.goal || 30;
  return (
    <>
      <Header title={t("Аналитика", "Analytics")}>
        <button className="secondary" onClick={() => set(!months)}>
          {months ? t("По дням", "Daily") : t("По месяцам", "Monthly")}
        </button>
      </Header>
      <Panel
        title={
          months
            ? t("Последние 12 месяцев", "Past 12 months")
            : t("Последние две недели", "Past two weeks")
        }
      >
        {chart.some((x) => x.read + x.learn + x.reviews) ? (
          <>
            <p>
              {t(
                "Чтение и учёба в минутах · линия показывает число ответов",
                "Reading and study in minutes · line shows answers",
              )}
            </p>
            <div style={{ height: 245, marginTop: 16 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart}>
                  <XAxis
                    dataKey="label"
                    fontSize={12}
                    minTickGap={20}
                    stroke="var(--muted)"
                  />
                  <YAxis width={33} stroke="var(--muted)" />
                  <YAxis
                    yAxisId="r"
                    orientation="right"
                    width={28}
                    allowDecimals={false}
                    stroke="var(--muted)"
                  />
                  <Tooltip contentStyle={{ background: "var(--surface)" }} />
                  <Bar
                    isAnimationActive={false}
                    dataKey="read"
                    name={t("Чтение", "Reading")}
                    fill="var(--accent)"
                    stackId="t"
                  />
                  <Bar
                    isAnimationActive={false}
                    dataKey="learn"
                    name={t("Учёба", "Study")}
                    fill="var(--bronze)"
                    stackId="t"
                  />
                  <Line
                    isAnimationActive={false}
                    dataKey="reviews"
                    name={t("Ответы", "Answers")}
                    yAxisId="r"
                    stroke="var(--ink)"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <details>
              <summary>{t("Таблица", "Table")}</summary>
              {chart.map((d) => (
                <Stat
                  key={d.key}
                  name={d.key}
                  value={
                    d.read + min + " / " + d.learn + min + " / " + d.reviews
                  }
                />
              ))}
            </details>
          </>
        ) : (
          <p>
            {t(
              "Откройте книгу, пройдите урок или повторите карточку. Здесь появится история занятий.",
              "Read a book, study a lesson or review a card to start tracking activity.",
            )}
          </p>
        )}
      </Panel>
      <div className="columns mt-6">
        <Panel title={t("Чтение", "Reading")}>
          <Stat name={t("Всего", "Total")} value={time(reading)} />
          <Stat
            name={t("Средний сеанс, с", "Average session, s")}
            value={
              reading.length
                ? Math.round(seconds(reading) / reading.length)
                : "—"
            }
          />
          <Stat
            name={t("Прочитано", "Finished")}
            value={books.filter((x) => x.status === "2").length}
          />
          <Stat
            name={t("Не дочитано", "Abandoned")}
            value={books.filter((x) => x.status === "5").length}
          />
          <p>
            {t("Дневная цель за 12 недель", "Daily goal over 12 weeks")} ·{" "}
            {goal + min}
          </p>
          <div className="heat">
            {series(84).map((d) => (
              <span
                role="img"
                key={d.key}
                aria-label={d.key + " · " + d.read + min}
                title={d.key + " · " + d.read + min}
                style={{ opacity: d.read >= goal ? 1 : d.read ? 0.48 : 0.1 }}
              />
            ))}
          </div>
          {books.length > 0 && (
            <details>
              <summary>
                {t("Авторы, жанры и языки", "Authors, genres and languages")}
              </summary>
              {distribution(books, "author")}
              <hr />
              {distribution(books, "genre")}
              <hr />
              {distribution(books, "language")}
            </details>
          )}
        </Panel>
        <Panel title={t("Обучение", "Study")}>
          <Stat
            name={t("Время занятий", "Study time")}
            value={time(sessions.filter((x) => x.sub === "learning"))}
          />
          <Stat
            name={t("Активные программы", "Active courses")}
            value={by("program").filter((x) => !x.done).length}
          />
          <Stat
            name={t("Завершено уроков", "Lessons completed")}
            value={
              lessons.filter((x) => x.done).length + " / " + lessons.length
            }
          />
          <Stat
            name={t("Выполнено заданий", "Assignments completed")}
            value={lessons.filter((x) => x.done && x.draft).length}
          />
          <Stat
            name={t("Верных ответов в уроках", "Correct lesson answers")}
            value={
              lessons.filter((x) => x.score).length +
              " / " +
              lessons.filter((x) => x.score != null).length
            }
          />
          <Stat name={t("Повторения", "Reviews")} value={reviews.length} />
          {distribution(by("program"), "genre")}
        </Panel>
        <Panel title={t("Знания", "Knowledge")}>
          <Stat
            name={t("Концепции", "Concepts")}
            value={by("concept").length}
          />
          <Stat name={t("Заметки", "Notes")} value={by("note").length} />
          <Stat
            name={t("Из них цитат", "Including quotes")}
            value={by("note").filter((x) => x.sub === "quote").length}
          />
          <Stat name={t("Связи", "Connections")} value={edges.length} />
          <Stat
            name={t("Изолированные узлы", "Isolated nodes")}
            value={nodes.filter((n) => !degree.has(n.id)).length}
          />
          {popular.slice(0, 4).map((n) => (
            <Row
              key={n.id}
              x={n}
              onClick={() => openItem(n)}
              sub={t("Связи", "Links") + " · " + degree.get(n.id)}
            />
          ))}
        </Panel>
        <Panel title={t("Недавно обновлены", "Recently updated")}>
          {all
            .filter((x) =>
              ["concept", "note", "research", "lesson"].includes(x.kind),
            )
            .slice(0, 5)
            .map((x) => (
              <Row key={x.id} x={x} onClick={() => openItem(x)} />
            ))}
          <a className="textlink" href="#graph">
            {t("Карта знаний", "Knowledge map")}
          </a>
        </Panel>
      </div>
    </>
  );
}
