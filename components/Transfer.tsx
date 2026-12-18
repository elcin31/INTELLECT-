import { features } from "@/lib/plans";
import { useEffect, useEffectEvent, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, ui, guest, t, toast, type Entry } from "@/lib/db";
import { backup, restore, exportRows } from "@/lib/portability";
import { sync, erase, resolveConflict, fileAction } from "@/lib/sync";
import { Panel, useSpace } from "./ui";
export function FileLocation({ book }: { book: Entry }) {
  const local = useLiveQuery(
    async () => !!(await db.files.get(book.id)),
    [book.id],
  );
  const [remote, set] = useState<boolean>(),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    user = ui((s) => s.user);
  async function action(mode: string) {
    B(true);
    E("");
    try {
      set(await fileAction(book, mode));
    } catch (e) {
      E(
        (e as Error).message ||
          t("Не удалось проверить файл", "File check failed"),
      );
    } finally {
      B(false);
    }
  }
  const check = useEffectEvent(() => fileAction(book, "status"));
  useEffect(() => {
    if (user === guest) return;
    let live = true;
    void check()
      .then((exists) => {
        if (live) set(exists);
      })
      .catch((e) => {
        if (live)
          E(
            (e as Error).message ||
              t("Не удалось проверить файл", "File check failed"),
          );
      });
    return () => {
      live = false;
    };
  }, [user, book.id, book.hash]);
  return (
    <>
      <small>
        {local
          ? t("На устройстве", "On device")
          : t("Нет файла на устройстве", "Missing local file")}
        {remote && t(" · В облаке", " · In cloud")}
      </small>
      {features.files && user !== guest && (
        <div className="row wrap">
          {local && remote === false && (
            <button
              type="button"
              disabled={busy}
              onClick={() => action("upload")}
            >
              {t("Загрузить в облако", "Upload to cloud")}
            </button>
          )}
          {remote && !local && (
            <button
              type="button"
              disabled={busy}
              onClick={() => action("download")}
            >
              {t("Скачать на устройство", "Download to device")}
            </button>
          )}
          {remote && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm(t("Удалить копию в облаке?", "Remove cloud copy?")) &&
                action("remove")
              }
            >
              {t("Удалить из облака", "Remove cloud copy")}
            </button>
          )}
          <small role="alert">{err}</small>
        </div>
      )}
    </>
  );
}
export default function Transfer() {
  const { all } = useSpace(),
    user = ui((s) => s.user),
    [busy, B] = useState(false);
  const conflicts = useLiveQuery(() => db.conflicts.toArray(), [user]) || [];
  const queued = useLiveQuery(
    () => db.items.filter((x) => !!x.dirty && x.kind !== "journal").count(),
    [user],
  );
  async function perform(task: () => Promise<unknown>) {
    B(true);
    try {
      const ok = await task();
      toast(
        ok === false
          ? t(
              "Подождите или проверьте соединение",
              "Please wait or check connection",
            )
          : t("Готово", "Done"),
      );
    } catch (e) {
      toast((e as Error).message || t("Ошибка операции", "Operation failed"));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <Panel title={t("Данные и экспорт", "Data and export")}>
        <p>
          {t(
            "Копия включает личные записи и файлы с этого устройства. Храните её в защищённом месте. Восстановление возможно в пустое пространство.",
            "Backups include local files and private entries. Store securely. Restore into an empty workspace.",
          )}
        </p>
        <div className="row wrap my-4">
          <button
            className="primary"
            disabled={busy}
            onClick={() => perform(backup)}
          >
            {t("Скачать копию", "Download backup")}
          </button>
          <label>
            {t("Восстановить", "Restore")}
            <input
              type="file"
              accept=".intellect"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (
                  file &&
                  confirm(
                    t(
                      "Заменить настройки и восстановить копию?",
                      "Replace preferences and restore backup?",
                    ),
                  )
                )
                  void perform(() => restore(file));
              }}
            />
          </label>
        </div>
        <div className="row wrap">
          {[
            ["book", t("Книги", "Books") + " CSV"],
            ["quote", t("Цитаты", "Quotes") + " CSV"],
            ["card", t("Карточки", "Cards") + " CSV"],
            ["note", t("Заметки", "Notes") + " MD"],
            ["journal", t("Дневник", "Journal") + " MD"],
            ["graph", t("Граф", "Graph") + " JSON"],
          ].map(([key, title]) => (
            <button
              key={key}
              className="secondary"
              onClick={() => exportRows(all, key)}
            >
              {title}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title={t("Хранилище", "Storage")}>
        {user !== guest && (
          <>
            <p>
              {t(
                "Синхронизация раз в минуту. Дневник и вложения остаются здесь. Файлы книг загружаются отдельно через меню книги.",
                "Sync runs every minute. Journal and attachments stay here. Upload books individually in book details.",
              )}
            </p>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => perform(sync)}
            >
              {t("Синхронизировать", "Sync")} · {queued}
            </button>
            {conflicts.map((c) => {
              const local = all.find((x) => x.id === c.id);
              return (
                <details key={c.id}>
                  <summary>
                    {t("Конфликт версий", "Version conflict")} ·{" "}
                    {local?.title || c.title}
                  </summary>
                  {[local, c].map((x, i) => (
                    <div key={i}>
                      <p>
                        {x && !x.deleted
                          ? [x.title, x.body, x.progress].join(" ")
                          : t("Удалено", "Deleted")}
                      </p>
                      <button
                        disabled={busy}
                        className="secondary"
                        onClick={() =>
                          confirm(
                            t(
                              "Заменить вторую версию?",
                              "Discard the other version?",
                            ),
                          ) && perform(() => resolveConflict(c, !i))
                        }
                      >
                        {i
                          ? t("Выбрать облачную", "Keep remote")
                          : t("Выбрать местную", "Keep local")}
                      </button>
                    </div>
                  ))}
                </details>
              );
            })}
          </>
        )}
        <p className="my-4">
          {t(
            "Браузер может освободить место, удалив данные сайта. Делайте копии регулярно.",
            "Browsers can evict site data. Back up regularly.",
          )}
        </p>
        <button
          disabled={busy}
          onClick={() => {
            if (
              prompt(
                t(
                  "Действие необратимо. Введите DELETE для подтверждения.",
                  "Irreversible. Type DELETE to confirm.",
                ),
              ) === "DELETE"
            )
              void perform(erase);
          }}
        >
          {user === guest
            ? t("Удалить локальные данные", "Erase local data")
            : t("Удалить аккаунт и данные", "Delete account and data")}
        </button>
      </Panel>
    </>
  );
}
