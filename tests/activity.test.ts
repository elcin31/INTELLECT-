import { expect, test } from "vitest";
import { activityClock } from "../lib/activity";

const start = new Date(2026, 11, 31, 23, 59, 57).getTime();
const date = "2026-12-31";

test("the last visible interval counts, background time does not", () => {
  const tick = activityClock(start, true);
  expect(tick(start + 1500, false)).toEqual([{ date, seconds: 1 }]);
  expect(tick(start + 2200, true)).toEqual([]);
  expect(tick(start + 2700, false)).toEqual([{ date, seconds: 2 }]);
  expect(tick(start + 2700, false)).toEqual([]);
});
test("local midnight splits totals, including across years", () => {
  const tick = activityClock(start, true);
  expect(tick(start + 5000, true)).toEqual([
    { date, seconds: 3 },
    { date: "2027-01-01", seconds: 2 },
  ]);
  expect(tick(start + 7000, true)).toEqual([
    { date: "2027-01-01", seconds: 4 },
  ]);
});
test("starting in a hidden tab produces no phantom time", () => {
  const tick = activityClock(start, false);
  expect(tick(start + 10000, true)).toEqual([]);
  expect(tick(start + 11500, true)).toEqual([
    { date: "2027-01-01", seconds: 1 },
  ]);
});
test("ignore suspension and backwards clock jumps, then resume", () => {
  const tick = activityClock(start, true);
  expect(tick(start + 120000, true)).toEqual([]);
  expect(tick(start, true)).toEqual([]);
  expect(tick(start + 3000, false)).toEqual([{ date, seconds: 3 }]);
});
