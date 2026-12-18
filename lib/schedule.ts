import { createEmptyCard, fsrs, type Grade } from "ts-fsrs";
const engine = fsrs();
export function schedule(
  previous: string | undefined,
  grade: Grade,
  now = new Date(),
) {
  const result = engine.next(
    previous ? JSON.parse(previous) : createEmptyCard(now),
    now,
    grade,
  );
  return {
    srs: JSON.stringify(result.card),
    due: result.card.due.getTime(),
    log: JSON.stringify(result.log),
  };
}
