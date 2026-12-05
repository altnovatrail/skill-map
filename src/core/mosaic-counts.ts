// The package's entry point ./mosaic-counts: the counts of the mosaic of areas and of the map of a
// week of its history, by the rule <novatrail-skill-mosaic> and <novatrail-skill-week> draw by, for
// what app shows beside them — the title line of the cognitive map and the week bar of Progress —,
// so that the numbers on one screen never part. It sees neither the DOM nor an element, and
// importing it registers nothing.

import { type Counts, type MosaicMap, type MosaicModule, mosaic } from "./mosaic.js";
import { type WeekIn, weekMap } from "./week.js";

export type { Counts, MosaicMap, MosaicModule, WeekIn };

/** The counts of an area of the mosaic. */
export interface AreaCounts extends Counts {
  /** Its code of the closed list of areas. */
  readonly code: string;
}

/** The counts of the mosaic: the whole map's and each area's. */
export interface MosaicCounts extends Counts {
  /** The areas with skills, in the order the mosaic draws them. */
  readonly areas: readonly AreaCounts[];
}

/**
 * The counts of the mosaic of a cognitive map at a time of the device: the same that
 * `<novatrail-skill-mosaic>` draws from the same modules, answer of GetCognitiveMap and time.
 * "Mastered" is `mastered` of `graded`, "by criteria" `byCriteria`, and the month's change `gain`,
 * null when the answer gives no start of the month.
 */
export function mosaicCounts(
  modules: readonly MosaicModule[],
  map: MosaicMap,
  now: Date,
): MosaicCounts {
  const { areas, mastered, graded, byCriteria, notAssessed, due, gain } = mosaic(modules, map, now);
  return {
    mastered,
    graded,
    byCriteria,
    notAssessed,
    due,
    gain,
    areas: areas.map(({ code, mastered, graded, byCriteria, notAssessed, due, gain }) => ({
      code,
      mastered,
      graded,
      byCriteria,
      notAssessed,
      due,
      gain,
    })),
  };
}

/** The counts of an area in a week of the history. */
export interface WeekAreaCounts extends Omit<Counts, "gain"> {
  /** Its code of the closed list of areas. */
  readonly code: string;
  /** Whether it is the area of the goal for the tutor, which its row marks with a star. */
  readonly isGoal: boolean;
  /** Its cells mastered in the week, by full ID; null for the first week of the answer. */
  readonly gained: readonly string[] | null;
}

/** The counts of a week of the history: the whole map's and each area's, at the week's end. */
export interface WeekCounts extends Omit<Counts, "gain"> {
  /** The areas with skills, in the order the map of the week draws them. */
  readonly areas: readonly WeekAreaCounts[];
  /**
   * The cells mastered in the week — at its end and not at the end of the week before —, by full
   * ID in the order of the map, the cells `<novatrail-skill-week>` rings; null for the first week
   * of the answer, which has no week before it to tell them by.
   */
  readonly gained: readonly string[] | null;
}

/**
 * The counts of a week of GetMapHistory at a time of the device: the same that
 * `<novatrail-skill-week>` draws from the same modules, week, week before it and goal — the code
 * of the goal's one area, or null with no goal. "N of M mastered" is `mastered` of `graded`, at
 * the week's end; "+N this week" is the length of `gained`.
 */
export function weekCounts(
  modules: readonly MosaicModule[],
  week: WeekIn,
  previous: WeekIn | null,
  goal: string | null,
  now: Date,
): WeekCounts {
  const { mosaic: drawn, gained } = weekMap(modules, week, previous, now);
  const mine = gained === null ? null : new Set(gained);
  const { mastered, graded, byCriteria, notAssessed, due } = drawn;
  return {
    mastered,
    graded,
    byCriteria,
    notAssessed,
    due,
    gained,
    areas: drawn.areas.map(({ code, cells, mastered, graded, byCriteria, notAssessed, due }) => ({
      code,
      isGoal: code === goal,
      mastered,
      graded,
      byCriteria,
      notAssessed,
      due,
      gained:
        mine === null ? null : cells.filter((cell) => mine.has(cell.skill)).map((c) => c.skill),
    })),
  };
}
