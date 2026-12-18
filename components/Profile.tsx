import Transfer from "./Transfer";
import { useState } from "react";
import { ui, openItem, configure, guest, t, toast, go } from "@/lib/db";
import { cloud } from "@/lib/auth";
import { Header, Row, Field, Panel, useSpace } from "./ui";
export function Account() {
  const user = ui((s) => s.user);
  const [email, set] = useState(""),
    [password, pass] = useState(""),
    [busy, wait] = useState(false);
  const { id } = useSpace();
  if (!cloud)
    return (
      <p>
        {t(
          "Локальный режим. Книги и записи хранятся в этом браузере. Для входа требуется подключение Supabase.",
          "Local mode. Books and entries are stored in this browser. Sign-in requires a configured Supabase project.",
        )}
      </p>
    );
  async function auth(mode: string) {
    if (!cloud || busy) return;
    wait(true);
    try {
      const options = { email, password };
      const result = await (mode === "register"
        ? cloud.auth.signUp(options)
        : mode === "login"
          ? cloud.auth.signInWithPassword(options)
          : mode === "magic"
            ? cloud.auth.signInWithOtp({ email })
            : mode === "forgot"
              ? cloud.auth.resetPasswordForEmail(email)
              : mode === "reset"
                ? cloud.auth.updateUser({ password })
                : cloud.auth.signOut({
                    scope: mode === "all" ? "global" : "local",
                  }));
      if (result.error) throw result.error;
      toast(
        ["magic", "forgot", "register"].includes(mode)
          ? t("Проверьте почту", "Check your inbox")
          : t("Готово", "Done"),
      );
      pass("");
      go("profile");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      {user !== guest && id !== "reset" ? (
        <div className="row wrap">
          <button className="secondary" onClick={() => auth("local")}>
            {t("Выйти", "Sign out")}
          </button>
          <button onClick={() => auth("all")}>
            {t("Выйти везде", "Sign out everywhere")}
          </button>
        </div>
      ) : (
        <>
          {id !== "reset" && (
            <Field type="email" label="Email" value={email} onChange={set} />
          )}
          <Field
            type="password"
            label={t("Пароль", "Password")}
            value={password}
            onChange={pass}
          />
          <div className="row wrap">
            {(id === "reset"
              ? [["reset", t("Сменить пароль", "Change password")]]
              : [
                  ["login", t("Войти", "Sign in")],
                  ["register", t("Регистрация", "Register")],
                  ["magic", t("Ссылка для входа", "Magic link")],
                  ["forgot", t("Восстановить доступ", "Reset password")],
                ]
            ).map(([m, title]) => (
              <button
                key={m}
                disabled={busy}
                className={m === "login" ? "primary" : "secondary"}
                onClick={() => auth(m)}
              >
                {title}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function Settings() {
  const { settings: s } = useSpace();
  return (
    <PreferenceFields key={JSON.stringify([s.title, s.goal, s.interest])} />
  );
}
function PreferenceFields() {
  const { settings: s } = useSpace();
  const [name, N] = useState(s.title),
    [goal, G] = useState(String(s.goal ?? 30)),
    [interest, I] = useState(s.interest);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        await configure({
          title: name.trim(),
          goal: Math.max(1, Math.min(1440, Math.round(Number(goal) || 30))),
          interest,
        });
        toast(t("Настройки сохранены", "Settings saved"));
      }}
    >
      <Field label={t("Имя", "Name")} value={name} onChange={N} />
      <Field
        label={t("Интересы и цели", "Interests and goals")}
        value={interest}
        onChange={I}
      />
      <Field
        label={t("Минут чтения в день", "Minutes of reading per day")}
        type="number"
        value={goal}
        onChange={G}
        required
      />
      <div className="columns">
        <label>
          {t("Оформление", "Theme")}
          <select
            value={s.theme ?? "paper"}
            onChange={(e) => configure({ theme: e.target.value })}
          >
            <option value="paper">{t("Бумага", "Paper")}</option>
            <option value="light">{t("Светлая", "Light")}</option>
            <option value="dark">{t("Тёмная", "Dark")}</option>
          </select>
        </label>
        <label>
          {t("Язык", "Language")}
          <select
            value={s.lang ?? "ru"}
            onChange={(e) => configure({ lang: e.target.value })}
          >
            <option value="ru">Русский</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <button className="primary">{t("Сохранить", "Save")}</button>
    </form>
  );
}
export default function Profile() {
  const { all } = useSpace(),
    books = all.filter((x) => x.kind === "book"),
    programs = all.filter((x) => x.kind === "program");
  return (
    <>
      <Header title={t("Профиль", "Profile")} />
      <div className="columns">
        <Panel title={t("Мои настройки", "My preferences")}>
          <Settings />
        </Panel>
        <Panel title={t("Аккаунт", "Account")}>
          <Account />
        </Panel>
        <Panel title={t("Мой путь", "My timeline")}>
          <p>
            {t("Прочитано книг", "Books finished")} ·{" "}
            {books.filter((x) => x.status === "2").length} ·{" "}
            {t("Завершено уроков", "Lessons completed")} ·{" "}
            {all.filter((x) => x.kind === "lesson" && x.done).length}
          </p>
          {all
            .filter((x) => x.kind === "session")
            .slice(0, 6)
            .map((x) => (
              <Row
                x={x}
                key={x.id}
                onClick={() => {
                  const n = all.find((v) => v.id === x.parent);
                  if (n) openItem(n);
                  else go("analytics");
                }}
              />
            ))}
          <a href="#analytics" className="textlink">
            {t("Аналитика", "Analytics")}
          </a>
        </Panel>
        <Panel title={t("Программы и коллекции", "Courses and collections")}>
          {programs.map((p) => (
            <Row x={p} key={p.id} sub={p.genre} onClick={() => openItem(p)} />
          ))}
          <a href="#library" className="textlink">
            {Array.from(
              new Set(books.map((x) => x.collection).filter(Boolean)),
            ).join(" · ") || t("Библиотека", "Library")}
          </a>
        </Panel>
        <Transfer />
      </div>
    </>
  );
}
