// The map of a week of the cognitive map's history: the mosaic of areas as it stood at the week's
// end, by the mosaic's own rule of cells and states, and the cells mastered in that week — mastered
// at its end and not at the end of the week before. A past week's state is the replay of the
// evidence log up to its end, review_due among it, so its review dates are read against that end,
// not against today.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type { HistoryWeek } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { type Mosaic, type MosaicModule, masteredCell, mosaic } from "./mosaic.js";

/** What the map of a week reads of a week of GetMapHistory: its start and its modules' states. */
export type WeekIn = Pick<HistoryWeek, "beginsAt" | "modules">;

/**
 * The shortest a week can be, in milliseconds: seven days, one of them an hour short where the
 * clocks go forward. Its end, midnight on the next Monday by the time zone of the request, is never
 * earlier.
 */
const SHORTEST_WEEK = (7 * 24 - 1) * 60 * 60 * 1000;

/** The map of a week: its mosaic, and what the week gave. */
export interface WeekMap {
  /** The mosaic at the week's end: its areas and their cells, each in its state of that week. */
  readonly mosaic: Mosaic;
  /**
   * The full IDs of the cells mastered in the week — mastered, due for review or not, at its end
   * and not at the end of the week before —, in the mosaic's order; null without the week before.
   */
  readonly gained: readonly string[] | null;
}

/**
 * The moment a past week of the history is read at: the earliest its end can be, whatever the
 * clocks did in it, so that a review date not later is due at its end too; one later than that and
 * due by the end, the replay's review_due already says. A week that may still last — the current
 * one — is read at the device's time.
 */
export function weekEnd(week: WeekIn, now: Date): Date {
  const begins = week.beginsAt;
  if (begins === undefined) return now;
  const end = Number(begins.seconds) * 1000 + Math.floor(begins.nanos / 1_000_000) + SHORTEST_WEEK;
  return Number.isFinite(end) && end < now.getTime() ? new Date(end) : now;
}

/**
 * The map of a week of GetMapHistory, and the cells mastered in it against the week before, the
 * one the answer gives before it: the first week of the answer has none, and gives no such cells.
 * The goal's items number the areas, as on the mosaic.
 */
export function weekMap(
  modules: readonly MosaicModule[],
  week: WeekIn,
  previous: WeekIn | null,
  goal: readonly GoalItem[],
  now: Date,
): WeekMap {
  const drawn = mosaic(modules, { modules: week.modules }, goal, weekEnd(week, now));
  if (previous === null) return { mosaic: drawn, gained: null };
  const before = mosaic(modules, { modules: previous.modules }, [], weekEnd(previous, now)).cells;
  const gained = drawn.areas.flatMap((area) =>
    area.cells
      .filter((cell) => {
        const then = before.get(cell.skill);
        return masteredCell(cell) && (then === undefined || !masteredCell(then));
      })
      .map((cell) => cell.skill),
  );
  return { mosaic: drawn, gained };
}
