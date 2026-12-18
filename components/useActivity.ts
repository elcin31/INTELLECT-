import { useEffect } from "react";
import { activityClock } from "@/lib/activity";
import { db, save, t, toast } from "@/lib/db";

export function useActivity(
  sub: "reading" | "learning",
  parent: string,
  title: string,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;
    const owner = db;
    const clock = activityClock(Date.now(), !document.hidden);
    const ids = new Map<string, string>();
    let away = false;
    const tick = () => {
      if (db !== owner) return;
      for (const { date, seconds } of clock(
        Date.now(),
        !away && !document.hidden,
      )) {
        const id = ids.get(date) ?? crypto.randomUUID();
        ids.set(date, id);
        void save({
          id,
          kind: "session",
          parent,
          title,
          sub,
          date,
          seconds,
        }).catch(() => {
          if (owner === db)
            toast(
              t(
                "Не удалось сохранить время занятия",
                "Could not save session time",
              ),
            );
        });
      }
    };
    const hide = () => {
      away = true;
      tick();
    };
    const show = () => {
      away = false;
      tick();
    };
    const timer = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      hide();
    };
  }, [sub, parent, title, enabled]);
}
