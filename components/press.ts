// One passive listener set for native controls. Never delay or synthesize clicks.
export function pressFeedback() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active: HTMLElement | undefined,
    pointer = -1,
    x = 0,
    y = 0,
    start = 0,
    timer = 0;
  function clear() {
    clearTimeout(timer);
    active?.removeAttribute("data-pressed");
    active = undefined;
    pointer = -1;
  }
  function down(e: PointerEvent) {
    clear();
    if (
      reduced.matches ||
      !e.isPrimary ||
      e.button !== 0 ||
      !(e.target instanceof Element)
    )
      return;
    const target = e.target.closest<HTMLElement>(
      "button:enabled,a[href],summary",
    );
    if (!target || target.closest('[aria-disabled="true"]')) return;
    active = target;
    pointer = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    start = performance.now();
    active.dataset.pressed = "";
  }
  function move(e: PointerEvent) {
    if (
      pointer === e.pointerId &&
      (Math.abs(e.clientX - x) > 10 || Math.abs(e.clientY - y) > 10)
    )
      clear();
  }
  function up(e: PointerEvent) {
    if (pointer !== e.pointerId) return;
    pointer = -1;
    timer = window.setTimeout(
      clear,
      Math.max(0, 100 - (performance.now() - start)),
    );
  }
  const opts = { passive: true, capture: true };
  window.addEventListener("pointerdown", down, opts);
  window.addEventListener("pointermove", move, opts);
  window.addEventListener("pointerup", up, opts);
  window.addEventListener("pointercancel", clear, opts);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", clear);
  return () => {
    clear();
    window.removeEventListener("pointerdown", down, true);
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", clear, true);
    window.removeEventListener("blur", clear);
    document.removeEventListener("visibilitychange", clear);
  };
}
