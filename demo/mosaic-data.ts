// The data of the page's mosaic of areas: the modules of the first slice of the pinned index, each
// with a synthetic answer of the page's presets, as GetCognitiveMap would give them together, the
// start of the month, and a goal for the tutor. Made up, of no learner.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { cognitiveMap, goalItem, moduleSkills } from "../src/core/mosaic.fixture.js";
import { type MosaicModule, mosaic } from "../src/core/mosaic.js";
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

/** What the page gives the mosaic. */
export interface MosaicData {
  readonly modules: readonly MosaicModule[];
  readonly cognitiveMap: GetCognitiveMapResponse;
  readonly goal: readonly GoalItem[];
}

/**
 * The mosaic's data from the page's graphs: the first slice's modules in the state of a preset;
 * with `month`, the skills mastered at the month's start, all but the last mastered of each module;
 * with `goal`, the area of logic first and the first locked skill second.
 */
export function mosaicData(
  choices: readonly PageGraph[],
  preset: MosaicPreset,
  month: boolean,
  goal: boolean,
  now: Date,
): MosaicData {
  const modules: MosaicModule[] = choices
    .filter((choice) => (FIRST_SLICE as readonly string[]).includes(choice.manifest.id))
    .map(({ manifest, graph, tiers, areas }) => ({ manifest, graph, tiers, areas: areas ?? {} }));
  const states = modules.map((module) =>
    moduleSkills(
      module.manifest.id,
      stateOf(preset, module.graph, module.tiers, module.manifest, now)?.skills ?? [],
    ),
  );
  const masteredThen = states.flatMap((module) => {
    const mastered = module.skills
      .filter((state) => state.masteryBand !== "")
      .map((state) => `${module.moduleId}/skill/${state.skill}`);
    return mastered.slice(0, -1);
  });
  const map = cognitiveMap(states, month ? masteredThen : undefined);
  const drawn = mosaic(modules, map, [], now);
  const locked = [...drawn.cells.values()].find((cell) => cell.shown === "locked");
  const items = goal
    ? [
        goalItem("area", "logic"),
        ...(locked === undefined ? [] : [goalItem("skill", locked.skill)]),
      ]
    : [];
  return { modules, cognitiveMap: map, goal: items };
}
