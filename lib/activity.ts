import { day } from "./model";

// Visibility at the START of an interval determines whether it counts.
export function activityClock(previous: number, visible: boolean) {
  const totals = new Map<string, number>();
  return (now: number, nextVisible: boolean) => {
    const changes: { date: string; seconds: number }[] = [];
    const start = previous,
      active = visible;
    previous = now;
    visible = nextVisible;
    // A long gap between 15-second ticks usually means the device slept.
    if (!active || now <= start || now - start > 65_000) return changes;
    function add(date: string, duration: number) {
      const before = totals.get(date) ?? 0;
      const after = before + duration;
      totals.set(date, after);
      const seconds = Math.floor(after / 1000);
      if (seconds > Math.floor(before / 1000)) changes.push({ date, seconds });
    }
    const from = new Date(start);
    const midnight = new Date(start);
    midnight.setHours(24, 0, 0, 0);
    add(day(from), Math.min(now, midnight.getTime()) - start);
    if (now > midnight.getTime()) add(day(midnight), now - midnight.getTime());
    return changes;
  };
}
