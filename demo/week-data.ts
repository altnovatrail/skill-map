// The data of the page's map of a week: the mosaic's modules and state as the current week of a
// history, its start the Monday of the device's week, and the week before it as the page's choice
// makes it — with the first three cells mastered this week not yet mastered, the same as this
// week, or none, the answer's first week. Made up, of no learner.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type {
  HistoryWeek,
  ModuleSkills,
} from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { historyWeek, moduleSkills } from "../src/core/mosaic.fixture.js";
import { type MosaicModule, masteredCell, mosaic } from "../src/core/mosaic.js";
import { type MosaicPreset, mosaicData, type PageGraph } from "./mosaic-data.js";

/**
 * The weeks the page offers: one in which up to three skills were mastered, one with nothing new,
 * and the first week of the answer, with no week before it.
 */
export type WeekChoice = "gained" | "quiet" | "first";

/** What the page gives the map of a week. */
export interface WeekData {
  readonly modules: readonly MosaicModule[];
  readonly week: HistoryWeek;
  readonly previousWeek: HistoryWeek | null;
  readonly goal: readonly GoalItem[];
}

const DAY = 24 * 60 * 60 * 1000;

/** Midnight UTC on the Monday of a time's week, as an ISO string. */
export function mondayOf(now: Date): string {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const sinceMonday = (new Date(midnight).getUTCDay() + 6) % 7;
  return new Date(midnight - sinceMonday * DAY).toISOString();
}

/** The states of the modules with the skills given, by full ID, not yet mastered. */
function beforeMastered(
  modules: readonly ModuleSkills[],
  skills: ReadonlySet<string>,
): ModuleSkills[] {
  return modules.map((module) =>
    moduleSkills(
      module.moduleId,
      module.skills.map((state) =>
        skills.has(`${module.moduleId}/skill/${state.skill}`)
          ? { ...state, masteryBand: "", reviewDue: false, reviewDate: undefined }
          : state,
      ),
    ),
  );
}

/**
 * The map of a week from the page's graphs: the first slice in the state of a preset, the current
 * week of a history, with the goal of the mosaic's two items, and the week before it as chosen.
 */
export function weekData(
  choices: readonly PageGraph[],
  preset: MosaicPreset,
  choice: WeekChoice,
  now: Date,
): WeekData {
  const { modules, cognitiveMap, goal } = mosaicData(
    choices,
    { preset, month: false, goal: "two", tutor: false },
    now,
  );
  // The first three cells mastered, in the order the map draws them: skills that stand on it.
  const drawn = mosaic(modules, cognitiveMap, [], now);
  const gained = new Set(
    drawn.areas
      .flatMap((area) => area.cells)
      .filter(masteredCell)
      .slice(0, 3)
      .map((cell) => cell.skill),
  );
  const begins = mondayOf(now);
  const week = historyWeek(begins, cognitiveMap.modules);
  const before = new Date(Date.parse(begins) - 7 * DAY).toISOString();
  const previousWeek =
    choice === "first"
      ? null
      : historyWeek(
          before,
          choice === "quiet" ? cognitiveMap.modules : beforeMastered(cognitiveMap.modules, gained),
        );
  return { modules, week, previousWeek, goal };
}
