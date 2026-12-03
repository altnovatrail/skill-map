// The data of the page's mosaic of areas: the modules of the first slice of the pinned index, each
// with a synthetic answer of the page's presets, as GetCognitiveMap would give them together, the
// start of the month, and a goal for the tutor. Made up, of no learner.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { cognitiveMap, goalItem, moduleSkills } from "../src/core/mosaic.fixture.js";
import { type MosaicModule, masteredCell, mosaic } from "../src/core/mosaic.js";
import { stateOf } from "./states.js";

/** A graph of the page, as graphs.ts offers it: a module with its manifest, tiers and areas. */
export type PageGraph = MosaicModule;

/** The modules of the first slice, which the page's mosaic gathers. */
export const FIRST_SLICE = [
  "novatrail/english-essays",
  "novatrail/olympiad-math",
  "novatrail/olympiad-tasks-1",
] as const;

/** The states the page's mosaic offers, the module map's presets with a state. */
export type MosaicPreset = "new" | "on-the-way" | "mastered";

/**
 * The goals the page offers: none, two items, or three — a full goal, its third a skill ready to
 * start or one mastered since it was set.
 */
export type MosaicGoal = "none" | "two" | "full" | "mastered";

/** What the page's controls choose for the mosaic. */
export interface MosaicChoice {
  readonly preset: MosaicPreset;
  /** Whether the answer has the month's start. */
  readonly month: boolean;
  readonly goal: MosaicGoal;
  /** Whether the deployment gives the profile no task of two skills, which then need the tutor. */
  readonly tutor: boolean;
}

/** What the page gives the mosaic. */
export interface MosaicData {
  readonly modules: readonly MosaicModule[];
  readonly cognitiveMap: GetCognitiveMapResponse;
  readonly goal: readonly GoalItem[];
}

/**
 * The mosaic's data from the page's graphs: the first slice's modules in the state of a preset;
 * with `month`, the skills mastered at the month's start, all but the last mastered of each module;
 * with `tutor`, the first skill in progress and the second ready to start with no tasks; with a
 * goal, the area of logic first and the first locked skill second, and a full goal the first skill
 * ready to start third, or the first skill mastered, else the first due for review.
 */
export function mosaicData(
  choices: readonly PageGraph[],
  { preset, month, goal, tutor }: MosaicChoice,
  now: Date,
): MosaicData {
  const modules: MosaicModule[] = choices
    .filter((choice) => (FIRST_SLICE as readonly string[]).includes(choice.manifest.id))
    .map(({ manifest, graph, tiers, areas }) => ({ manifest, graph, tiers, areas: areas ?? {} }));
  let states = modules.map((module) =>
    moduleSkills(
      module.manifest.id,
      stateOf(preset, module.graph, module.tiers, module.manifest, now)?.skills ?? [],
    ),
  );
  if (tutor) {
    const cells = [...mosaic(modules, cognitiveMap(states), [], now).cells.values()];
    const none = new Set(
      [
        cells.find((cell) => cell.shown === "practising"),
        cells.filter((cell) => cell.shown === "ready")[1],
      ].flatMap((cell) => (cell === undefined ? [] : [cell.skill])),
    );
    states = states.map((module) =>
      moduleSkills(
        module.moduleId,
        module.skills.map((state) =>
          none.has(`${module.moduleId}/skill/${state.skill}`) ? { ...state, noTasks: true } : state,
        ),
      ),
    );
  }
  const masteredThen = states.flatMap((module) => {
    const mastered = module.skills
      .filter((state) => state.masteryBand !== "")
      .map((state) => `${module.moduleId}/skill/${state.skill}`);
    return mastered.slice(0, -1);
  });
  const map = cognitiveMap(states, month ? masteredThen : undefined);
  const drawn = mosaic(modules, map, [], now);
  const cells = [...drawn.cells.values()];
  const locked = cells.find((cell) => cell.shown === "locked");
  const ready = cells.find((cell) => cell.shown === "ready" && !cell.noTasks);
  const mastered = cells.find((cell) => cell.shown === "mastered") ?? cells.find(masteredCell);
  const third = goal === "full" ? ready : goal === "mastered" ? mastered : undefined;
  const items =
    goal === "none"
      ? []
      : [
          goalItem("area", "logic"),
          ...(locked === undefined ? [] : [goalItem("skill", locked.skill)]),
          ...(third === undefined ? [] : [goalItem("skill", third.skill)]),
        ];
  return { modules, cognitiveMap: map, goal: items };
}
