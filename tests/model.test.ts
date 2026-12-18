import { expect, it } from "vitest";
import { norm, percent, csv, safeUrl } from "../lib/model";
import { schedule } from "../lib/schedule";
import { splitText } from "../lib/books";
it("schedules all FSRS grades and restores state", () => {
  const now = new Date("2026-01-01");
  const a = [1, 2, 3, 4].map((i) =>
    schedule(undefined, i as 1 | 2 | 3 | 4, now),
  );
  expect(a[3].due).toBeGreaterThan(a[0].due);
  expect(JSON.parse(schedule(a[2].srs, 3, new Date(a[2].due)).srs).reps).toBe(
    2,
  );
});
it("matches Cyrillic and preserves chapter order", () => {
  expect(norm("ЁЖ")).toBe("еж");
  expect(splitText("# I\nслово\n# II\nмир").map((p) => p.text)).toEqual([
    "слово",
    "мир",
  ]);
});
it("prevents invalid values, unsafe links and CSV formulas", () => {
  expect(percent(1, 0)).toBe(0);
  expect(percent(Infinity, 1)).toBe(0);
  expect(safeUrl("javascript:alert(1)")).toBeUndefined();
  expect(csv([["=12"]])).toContain("'=12");
});
import { validate } from "../lib/portability";
import { network } from "../lib/knowledge";
import { fresh } from "../lib/db";
it("rejects malformed entries and reader CSS from archives", () => {
  const x = fresh({ kind: "note", title: "Текст" });
  expect(validate(x)).toEqual(x);
  expect(() => validate({ ...x, id: "../a" })).toThrow();
  expect(() =>
    validate({ ...x, settings: '{"paper":"url(https://example.com)"}' }),
  ).toThrow();
});
it("keeps manual edges and avoids ambiguous links", () => {
  const x = fresh({ kind: "note", title: "Время" }),
    y = fresh({ kind: "note", title: "История", body: "[[Время]]" });
  expect(network([x, y]).edges).toHaveLength(1);
  expect(network([x, y, { ...x, id: "second" }]).edges).toHaveLength(0);
});
