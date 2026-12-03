// The package's entry point ./mosaic-counts: the counts of the mosaic of areas, by the rule
// <novatrail-skill-mosaic> draws by, for what app shows beside it — the title line of the cognitive
// map and the bar of the goal for the tutor —, so that the numbers on one screen never part. It
// sees neither the DOM nor the element, and importing it registers nothing.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import {
  type Counts,
  type GoalProgress,
  type MosaicMap,
  type MosaicModule,
  mosaic,
} from "./mosaic.js";

export type { Counts, GoalProgress, MosaicMap, MosaicModule };

/** The counts of an area of the mosaic. */
export interface AreaCounts extends Counts {
  /** Its code of the closed list of areas. */
  readonly code: string;
  /** The number of the goal's item that names it, from 1, or null. */
  readonly goal: number | null;
}

/** The counts of the mosaic: the whole map's, each area's and how far each item of the goal is. */
export interface MosaicCounts extends Counts {
  /** The areas with skills, in the order the mosaic draws them. */
  readonly areas: readonly AreaCounts[];
  /** How far each item of the goal is, in the goal's order. */
  readonly goal: readonly GoalProgress[];
}

/**
 * The counts of the mosaic of a cognitive map at a time of the device: the same that
 * `<novatrail-skill-mosaic>` draws from the same modules, answer of GetCognitiveMap, goal and time.
 * "Mastered" is `mastered` of `graded`, "by criteria" `byCriteria`, and the month's change `gain`,
 * null when the answer gives no start of the month.
 */
export function mosaicCounts(
  modules: readonly MosaicModule[],
  map: MosaicMap,
  goal: readonly GoalItem[],
  now: Date,
): MosaicCounts {
  const {
    areas,
    goal: progress,
    mastered,
    graded,
    byCriteria,
    notAssessed,
    due,
    gain,
  } = mosaic(modules, map, goal, now);
  return {
    mastered,
    graded,
    byCriteria,
    notAssessed,
    due,
    gain,
    areas: areas.map(
      ({ code, goal: item, mastered, graded, byCriteria, notAssessed, due, gain }) => ({
        code,
        goal: item,
        mastered,
        graded,
        byCriteria,
        notAssessed,
        due,
        gain,
      }),
    ),
    goal: progress,
  };
}
