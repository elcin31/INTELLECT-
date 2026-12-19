import {
  useLayoutEffect,
  type FocusEvent,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { X, Trash2, ArrowRight, Plus, ChevronLeft } from "lucide-react";
import {
  type Space,
  type Entry,
  defaultSettings,
  go,
  t,
  modal,
  remove,
  dateText,
  ui,
} from "@/lib/db";
export const Data = createContext<Space>({
  all: [],
  settings: defaultSettings,
  id: "",
});
export const useSpace = () => useContext(Data);
export function Icon({
  title,
  children,
  onClick,
  active = false,
  disabled = false,
}: {
  title: string;
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={"icon " + (active ? "active" : "")}
      aria-label={title}
      title={title}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="between">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function positionToast() {
  const toast = document.querySelector<HTMLElement>(".toast");
  const focus = document.activeElement;
  if (!toast || !focus?.matches(":focus-visible") || focus.closest("dialog"))
    return;
  const box = focus.getBoundingClientRect();
  toast.classList.remove("toast-top");
  const message = toast.getBoundingClientRect();
  if (box.bottom + 6 > message.top && box.top - 6 < message.bottom)
    toast.classList.add("toast-top");
}

// Browser Tab scrolling does not account for fixed navigation or a sticky Save row.
export function revealFocus({ target }: FocusEvent<HTMLElement>) {
  requestAnimationFrame(() => {
    if (target !== document.activeElement || !target.matches(":focus-visible"))
      return;
    const dialog = target.closest("dialog");
    const box = target.getBoundingClientRect();
    const bounds = dialog?.getBoundingClientRect();
    const bar =
      dialog?.querySelector("form .sticky") ??
      (!dialog ? document.querySelector(".bottom") : null);
    if (bar?.contains(target)) return;
    const top = bounds?.top ?? 0;
    const bottom = bar?.getClientRects().length
      ? bar.getBoundingClientRect().top
      : (bounds?.bottom ?? innerHeight);
    if (box.top < top + 6 || box.bottom > bottom - 6)
      target.scrollIntoView({ block: "center", inline: "nearest" });
    if (!dialog) positionToast();
  });
}
export function Dialog({
  title,
  children,
  inlineStatus = false,
  onDismiss = () => modal(),
}: {
  title: string;
  children: ReactNode;
  inlineStatus?: boolean;
  onDismiss?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    message = ui((s) => s.message);
  // Close while still attached so the browser can restore the invoking control.
  useLayoutEffect(() => {
    const d = ref.current!;
    const opener = document.activeElement;
    d.showModal();
    d.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    const viewport = window.visualViewport;
    function fitDialog() {
      if (!viewport) return;
      d.style.setProperty("--visible-height", viewport.height + "px");
      d.style.setProperty("--visible-top", viewport.offsetTop + "px");
    }
    fitDialog();
    viewport?.addEventListener("resize", fitDialog);
    viewport?.addEventListener("scroll", fitDialog);
    return () => {
      viewport?.removeEventListener("resize", fitDialog);
      viewport?.removeEventListener("scroll", fitDialog);
      d.close();
      if (
        document.activeElement === document.body &&
        opener instanceof HTMLElement &&
        opener.isConnected
      )
        opener.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onFocusCapture={revealFocus}
      aria-label={title}
      onCancel={onDismiss}
      onClick={(e) => {
        if (e.target === ref.current) onDismiss();
      }}
    >
      <div className="stack">
        <div className="between">
          <h2>{title}</h2>
          <Icon title={t("Закрыть", "Close")} onClick={onDismiss}>
            <X />
          </Icon>
        </div>
        {children}
        {!inlineStatus && message && (
          <div role="status" className="dialogstatus">
            {message}
          </div>
        )}
      </div>
    </dialog>
  );
}
export function Header({
  title,
  add,
  children,
  back,
}: {
  title: string;
  add?: () => void;
  children?: ReactNode;
  back?: string;
}) {
  return (
    <div className="between wrap heading">
      <div className="row">
        {back && (
          <Icon title={t("Назад", "Back")} onClick={() => go(back)}>
            <ChevronLeft />
          </Icon>
        )}
        <h1>{title}</h1>
      </div>
      <div className="row wrap">
        {children}
        {add && (
          <button className="primary" onClick={add}>
            <Plus />
            {t("Создать", "Create")}
          </button>
        )}
      </div>
    </div>
  );
}
export function Empty({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Row({
  x,
  onClick,
  sub,
  extra,
}: {
  x: Entry;
  onClick: () => void;
  sub?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="line">
      <button className="grow plain" onClick={onClick}>
        <strong>
          {x.title || x.body?.slice(0, 70) || t("Без названия", "Untitled")}
        </strong>
        <small>{sub ?? dateText(x.updated)}</small>
      </button>
      {extra ?? <ArrowRight />}
    </div>
  );
}
export function Delete({ entry, after }: { entry: Entry; after: () => void }) {
  return (
    <Icon
      title={t("Удалить", "Delete")}
      onClick={async () => {
        if (await remove(entry)) after();
      }}
    >
      <Trash2 />
    </Icon>
  );
}
export function MoreList<T>({
  items,
  render,
  step = 50,
}: {
  items: T[];
  render: (v: T) => ReactNode;
  step?: number;
}) {
  const [limit, set] = useState(step);
  return (
    <>
      {items.slice(0, limit).map(render)}
      {items.length > limit && (
        <button className="secondary" onClick={() => set(limit + step)}>
          {t("Показать ещё", "Show more")}
        </button>
      )}
    </>
  );
}
export function Field({
  label,
  value,
  onChange,
  area = false,
  type = "text",
  required = false,
}: {
  label: string;
  value?: string;
  onChange: (s: string) => void;
  area?: boolean;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      {area ? (
        <textarea
          value={value || ""}
          required={required}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          required={required}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}
