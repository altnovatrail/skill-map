// The data of the page's mosaic of areas: two modules of the pinned index, each with a
// synthetic answer of the page's presets, as GetCognitiveMap would give them together, and the
// start of the month. Made up, of no learner.

import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { cognitiveMap, moduleSkills } from "../src/core/mosaic.fixture.js";
import { type MosaicModule, mosaic } from "../src/core/mosaic.js";
import { stateOf } from "./states.js";

/** A graph of the page, as graphs.ts offers it: a module with its manifest, tiers and areas. */
export type PageGraph = MosaicModule;

/** The modules the page's mosaic gathers, those of the index with a graph of many skills. */
export const MOSAIC_MODULES = ["novatrail/olympiad-tasks-1", "novatrail/olympiad-tasks-2"] as const;

/** The states the page's mosaic offers, the module map's presets with a state. */
export type MosaicPreset = "new" | "on-the-way" | "mastered";

/** What the page's controls choose for the mosaic. */
export interface MosaicChoice {
  readonly preset: MosaicPreset;
  /** Whether the answer has the month's start. */
  readonly month: boolean;
  /** Whether the deployment gives the profile no task of two skills, which then need the tutor. */
  readonly tutor: boolean;
}

/** What the page gives the mosaic. */
export interface MosaicData {
  readonly modules: readonly MosaicModule[];
  readonly cognitiveMap: GetCognitiveMapResponse;
}

/**
 * The mosaic's data from the page's graphs: the modules of MOSAIC_MODULES in the state of a preset;
 * with `month`, the skills mastered at the month's start, all but the last mastered of each module;
 * with `tutor`, the first skill in progress and the second ready to start with no tasks.
 */
export function mosaicData(
  choices: readonly PageGraph[],
  { preset, month, tutor }: MosaicChoice,
  now: Date,
): MosaicData {
  const modules: MosaicModule[] = choices
    .filter((choice) => (MOSAIC_MODULES as readonly string[]).includes(choice.manifest.id))
    .map(({ manifest, graph, tiers, areas }) => ({ manifest, graph, tiers, areas: areas ?? {} }));
  let states = modules.map((module) =>
    moduleSkills(
      module.manifest.id,
      stateOf(preset, module.graph, module.tiers, module.manifest, now)?.skills ?? [],
    ),
  );
  if (tutor) {
    const cells = [...mosaic(modules, cognitiveMap(states), now).cells.values()];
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
          none.has(`${module.moduleId}/skill/${state.skill}`)
            ? { ...state, noTasks: true, noTasksReason: 1 }
            : state,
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
  return { modules, cognitiveMap: map };
}
