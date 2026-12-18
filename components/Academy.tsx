import { useEffect, useRef, useState } from "react";
import { Plus, PenLine, Layers, Check } from "lucide-react";
import {
  db,
  save,
  fresh,
  ui,
  t,
  patch,
  day,
  go,
  openItem,
  modal,
  safeUrl,
  toast,
  percent,
  norm,
  type Entry,
} from "@/lib/db";
import { courses } from "@/lib/courses";
import { Header, Row, useSpace, Icon, Field, Empty } from "./ui";
import { Body } from "./Notes";
async function enroll(course: ReturnType<typeof courses>[number]) {
  const { lessons, ...info } = course;
  const p = fresh({ ...info, kind: "program" });
  await db.items.bulkPut([
    p,
    ...lessons.map(([title, body, task, question, answer, url], i) =>
      fresh({
        kind: "lesson",
        title,
        body,
        task,
        question,
        answer,
        url,
        module: course.genre,
        parent: p.id,
        at: i + 1,
      }),
    ),
  ]);
  go("academy/" + p.id);
}
function Lesson({ x, program }: { x: Entry; program: Entry }) {
  const { all } = useSpace(),
    [answer, A] = useState(""),
    [work, W] = useState(x.draft || ""),
    [result, R] = useState("");
  useEffect(() => {
    const start = Date.now(),
      store = db;
    return () => {
      const seconds = Math.floor((Date.now() - start) / 1000);
      if (seconds > 2)
        void store.items.put(
          fresh({
            kind: "session",
            title: x.title,
            sub: "learning",
            parent: x.id,
            date: day(),
            seconds,
          }),
        );
    };
  }, [x.id]);
  async function finish() {
    const ok =
      !x.question || !x.answer || norm(answer.trim()) === norm(x.answer.trim());
    if (x.task && !work.trim()) {
      R(t("Запишите решение задания", "Write your solution"));
      return;
    }
    await patch(x.id, {
      draft: work,
      done: ok || x.done,
      score: x.answer ? (ok ? 1 : 0) : undefined,
    });
    if (!ok) {
      R(
        t(
          "Проверьте ответ и попробуйте ещё раз.",
          "Review your answer and try again.",
        ),
      );
      return;
    }
    if (
      all
        .filter(
          (v) =>
            v.parent === program.id && v.kind === "lesson" && v.id !== x.id,
        )
        .every((v) => v.done)
    )
      await patch(program.id, { done: true });
    go("academy/" + program.id);
  }
  return (
    <div className="stack">
      <div className="between wrap">
        <h2>{x.title}</h2>
        <div className="row">
          <Icon
            title={t("Карточка", "Card")}
            onClick={() =>
              modal("card", {
                parent: x.id,
                title: x.question || x.title,
                body: x.answer || x.body,
              })
            }
          >
            <Layers />
          </Icon>
          <Icon
            title={t("Изменить урок", "Edit lesson")}
            onClick={() => modal("lesson", x)}
          >
            <PenLine />
          </Icon>
        </div>
      </div>
      <Body x={x} />
      {safeUrl(x.url) && (
        <a rel="noreferrer" target="_blank" href={x.url} className="textlink">
          {t("Открыть источник", "Open source")} ↗
        </a>
      )}
      {x.links
        ?.map((id) => all.find((n) => n.id === id))
        .map((n) => n && <Row key={n.id} x={n} onClick={() => openItem(n)} />)}
      {x.task && (
        <Field
          area
          label={x.task}
          value={work}
          onChange={(v) => {
            W(v);
            patch(x.id, { draft: v });
          }}
        />
      )}
      {x.question && <Field label={x.question} value={answer} onChange={A} />}
      <p role="status">{result}</p>
      <button className="primary" onClick={finish}>
        <Check />
        {t("Завершить урок", "Complete lesson")}
      </button>
    </div>
  );
}
export default function Academy() {
  const { all, id } = useSpace(),
    p = all.find((x) => x.kind === "program" && x.id === id),
    my = all.filter((x) => x.kind === "program"),
    lessons = all.filter((x) => x.kind === "lesson"),
    sub = ui((s) => s.route.split("/")[2]);
  const rows = lessons
      .filter((x) => x.parent === id)
      .sort((a, b) => (a.at || a.created) - (b.at || b.created)),
    active = rows.find((x) => x.id === sub);
  const calendar = [...my, ...lessons]
    .filter((n) => n.date && !n.done)
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const progress = (r: Entry[]) =>
    percent(r.filter((x) => x.done).length, r.length);
  return p ? (
    <>
      <Header title={p.title} back="academy">
        <Icon
          title={t("Изменить план", "Edit plan")}
          onClick={() => modal("program", p)}
        >
          <PenLine />
        </Icon>
        <button
          className="primary"
          onClick={() => modal("lesson", { parent: id, date: p.date })}
        >
          <Plus />
          {t("Урок", "Lesson")}
        </button>
      </Header>
      <div className="split">
        <div>
          <p>
            {p.genre} · {progress(rows)}%
          </p>
          <progress
            value={progress(rows)}
            max={100}
            aria-label={t("Прогресс", "Progress")}
          />
          {Array.from(new Set(rows.map((n) => n.module))).map((m) => (
            <div className="mt-6" key={m || "default"}>
              <h3>{m}</h3>
              {rows
                .filter((x) => x.module === m)
                .map((n) => (
                  <Row
                    key={n.id}
                    x={n}
                    onClick={() => openItem(n)}
                    sub={n.date || ""}
                    extra={n.done ? <Check /> : null}
                  />
                ))}
            </div>
          ))}
        </div>
        {active ? (
          <Lesson key={active.id} x={active} program={p} />
        ) : (
          <div className="stack">
            <Body x={p} />
            {rows.length ? (
              <button
                className="secondary"
                onClick={() => openItem(rows.find((x) => !x.done) || rows[0])}
              >
                {p.done
                  ? t("Пройти ещё раз", "Revisit")
                  : t("Перейти к уроку", "Open lesson")}
              </button>
            ) : (
              <Empty>
                {t(
                  "Добавьте первый урок и укажите модуль.",
                  "Add the first lesson and name its module.",
                )}
              </Empty>
            )}
          </div>
        )}
      </div>
    </>
  ) : (
    <>
      <Header
        title={t("Академия", "Academy")}
        add={() => modal("program", { date: "" })}
      />
      {my.length > 0 && (
        <section>
          <h2>{t("Мои программы", "My programs")}</h2>
          {my.map((n) => (
            <Row
              key={n.id}
              x={n}
              sub={n.genre}
              onClick={() => openItem(n)}
              extra={
                <strong>
                  {progress(lessons.filter((l) => l.parent === n.id))}%
                </strong>
              }
            />
          ))}
        </section>
      )}
      <section className="dashsection">
        <h2>{t("Стартовые программы", "Starter programs")}</h2>
        {courses().map((c, i) => (
          <div className="course" key={i}>
            <span>0{i + 1}</span>
            <div>
              <small>{c.genre}</small>
              <h3>{c.title}</h3>
              <p className="muted">{c.body}</p>
            </div>
            <button
              className="secondary"
              onClick={() => {
                const exist = my.find((x) => x.title === c.title);
                if (exist) openItem(exist);
                else enroll(c);
              }}
            >
              {my.find((x) => x.title === c.title)
                ? t("Открыть", "Open")
                : t("Начать", "Start")}
            </button>
          </div>
        ))}
      </section>
      {!!calendar.length && (
        <section className="dashsection">
          <h2>{t("Учебный календарь", "Study calendar")}</h2>
          {calendar.map((n) => (
            <Row key={n.id} x={n} sub={n.date} onClick={() => openItem(n)} />
          ))}
        </section>
      )}
    </>
  );
}
