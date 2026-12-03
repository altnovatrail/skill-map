// The mosaic of areas: every skill of every module of the cognitive map, each a cell in its area,
// with the counts the areas' headings, app's title line and its goal bar show, and the path to a
// skill. A cell is a skill of its own module, by its full ID: the module format gives no two
// modules one skill, and modules meet only through anchor skills, which a cell marks. The state of
// a cell is the module map's, by the same rule, so a skill shows the same on both.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type {
  GetCognitiveMapResponse,
  ModuleSkills,
} from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import AREAS_FILE from "@altnovatrail/spec/format/areas.json" with { type: "json" };
import type { Areas } from "@altnovatrail/spec/formatv0";
import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { mapStates, type Shown, shownOf } from "./states.js";

/**
 * The closed list of areas of the release of spec the package is built on: each area's title in
 * each language of the interface, in the list's order, and each subject's fallback area.
 */
export const AREAS: Areas = AREAS_FILE as Areas;

/** A module of the mosaic: what app takes by the digest of its current version. */
export interface MosaicModule {
  /** The open view of its manifest, GetManifest: its ID, subject and explanation language. */
  readonly manifest: Manifest;
  /** The open view of its skill graph, GetSkillGraph. */
  readonly graph: SkillGraph;
  /** The tier of each skill, `skill_tiers` of GetSkillGraph. */
  readonly tiers: Readonly<Record<string, number>>;
  /** The area of each skill, `skill_areas` of GetSkillGraph: empty for a package before areas. */
  readonly areas: Readonly<Record<string, string>>;
}

/** What the mosaic reads of GetCognitiveMap: the state of each module, and the month's start. */
export type MosaicMap = Pick<GetCognitiveMapResponse, "modules" | "windowStart">;

/** A cell: a skill of a module. */
export interface MosaicCell {
  /** Its full ID, the module's ID, `skill` and the local ID joined by `/`. */
  readonly skill: string;
  /** Its module's ID. */
  readonly module: string;
  /** Its local ID in the module. */
  readonly id: string;
  /** Its tier in its module. */
  readonly tier: number;
  /** The code of its area. */
  readonly area: string;
  /** Its state, or the mark of a skill of `rubric` or `none`. */
  readonly shown: Shown;
  /** Whether the learner may take it: as the module map's choice. */
  readonly open: boolean;
  /** Whether the deployment can give the learner no task of it. */
  readonly noTasks: boolean;
  /** Whether it teaches an anchor skill of the shared taxonomy, by which modules meet. */
  readonly anchor: boolean;
  /** The anchor skills it teaches, by ID, in the graph's order. */
  readonly teaches: readonly string[];
  /** The full IDs of its prerequisites among its module's cells, in the graph's order. */
  readonly prerequisites: readonly string[];
  /** Its prerequisites that are anchor skills, by ID, in the graph's order. */
  readonly anchorPrerequisites: readonly string[];
  /** The number of the goal's item that names it, from 1, or null. */
  readonly goal: number | null;
}

/** The counts of a set of cells. */
export interface Counts {
  /** Cells mastered: due for review or not. */
  readonly mastered: number;
  /** Cells of skills with a verdict, which can be mastered. */
  readonly graded: number;
  /** Cells of skills with feedback by criteria. */
  readonly byCriteria: number;
  /** Cells of skills not assessed. */
  readonly notAssessed: number;
  /** Cells due for review. */
  readonly due: number;
  /**
   * Mastered now less mastered at the start of the window of the indicators, or null when the
   * answer gives no start: then no change over a month is shown.
   */
  readonly gain: number | null;
}

/** An area of the mosaic, with its cells. */
export interface MosaicArea extends Counts {
  /** Its code of the closed list. */
  readonly code: string;
  /** Its cells: by tier, then by module ID, then by local ID. */
  readonly cells: readonly MosaicCell[];
  /** The number of the goal's item that names it, from 1, or null. */
  readonly goal: number | null;
  /** How many of its cells are mastered, due for review, in progress and ready to start. */
  readonly bar: Readonly<Record<BarState, number>>;
}

/** The states the bar under an area's heading has a part for. */
export type BarState = "mastered" | "review" | "practising" | "ready";

/** How far an item of the goal is: an area's cells mastered, or a skill's steps. */
export type GoalProgress =
  | {
      readonly kind: "area";
      /** Its number in the goal, from 1. */
      readonly item: number;
      readonly area: string;
      readonly mastered: number;
      readonly graded: number;
      /** Its cells in progress or ready to start that have tasks: what it could lead to now. */
      readonly reachable: number;
    }
  | {
      readonly kind: "skill";
      readonly item: number;
      readonly skill: string;
      /** Whether the skill is a cell of the mosaic. */
      readonly found: boolean;
      /** The steps of its path: its prerequisites not mastered, and itself unless mastered. */
      readonly steps: number;
      /** The steps in progress or ready to start that have tasks. */
      readonly reachable: number;
    };

/** The mosaic of a cognitive map. */
export interface Mosaic extends Counts {
  /** The areas with cells, in the order of the closed list, an unknown code after them. */
  readonly areas: readonly MosaicArea[];
  /** Every cell, by its full ID. */
  readonly cells: ReadonlyMap<string, MosaicCell>;
  /** How far each item of the goal is, in the goal's order; an item of neither kind is left out. */
  readonly goal: readonly GoalProgress[];
}

/** Compares strings by their code units, as the IDs of the format are compared. */
function byCode(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}

/** The cells in the order of an area: by tier, then by module, then by local ID. */
export function byDepth(a: MosaicCell, b: MosaicCell): number {
  return a.tier - b.tier || byCode(a.module, b.module) || byCode(a.id, b.id);
}

/**
 * The area of a skill: its package's `skill_areas`, or else the graph's own `area`, or else its
 * subject's fallback, the first the closed list knows; with none known, the first given.
 */
function areaOf(module: MosaicModule, id: string): string | null {
  const candidates = [
    Object.hasOwn(module.areas, id) ? module.areas[id] : undefined,
    module.graph.skills[id]?.area,
    AREAS.subjects[module.manifest.subject],
  ].filter((code): code is string => typeof code === "string" && code !== "");
  return candidates.find((code) => Object.hasOwn(AREAS.areas, code)) ?? candidates[0] ?? null;
}

/** Whether a cell is mastered, its review due or not. */
export function masteredCell(cell: MosaicCell): boolean {
  return cell.shown === "mastered" || cell.shown === "review";
}

/** Whether an item of the goal could give a cell now: in progress or ready, with tasks. */
function reachableCell(cell: MosaicCell): boolean {
  return (cell.shown === "practising" || cell.shown === "ready") && !cell.noTasks;
}

/** The counts of some cells, the gain by the skills mastered at the window's start. */
function countsOf(cells: readonly MosaicCell[], before: ReadonlySet<string> | null): Counts {
  const mastered = cells.filter(masteredCell).length;
  return {
    mastered,
    graded: cells.filter((cell) => cell.shown !== "rubric" && cell.shown !== "none").length,
    byCriteria: cells.filter((cell) => cell.shown === "rubric").length,
    notAssessed: cells.filter((cell) => cell.shown === "none").length,
    due: cells.filter((cell) => cell.shown === "review").length,
    gain: before === null ? null : mastered - cells.filter((cell) => before.has(cell.skill)).length,
  };
}

/**
 * The mosaic of a cognitive map at a time of the device. A module of the answer stands by its
 * first record, and only with its graph among `modules`, the first of its ID; a skill without a
 * tier stands nowhere, as on the module map. The goal's items are Profile.goal's.
 */
export function mosaic(
  modules: readonly MosaicModule[],
  map: MosaicMap,
  goal: readonly GoalItem[],
  now: Date,
): Mosaic {
  const graphs = new Map<string, MosaicModule>();
  for (const module of modules) {
    if (!graphs.has(module.manifest.id)) graphs.set(module.manifest.id, module);
  }
  const goalSkills = new Map<string, number>();
  const goalAreas = new Map<string, number>();
  goal.forEach((item, index) => {
    const into = item.item.case === "skill" ? goalSkills : goalAreas;
    if (item.item.case !== undefined && !into.has(item.item.value)) {
      into.set(item.item.value, index + 1);
    }
  });

  const cells = new Map<string, MosaicCell>();
  const seen = new Set<string>();
  for (const states of map.modules) {
    const module = graphs.get(states.moduleId);
    if (seen.has(states.moduleId) || module === undefined) continue;
    seen.add(states.moduleId);
    for (const cell of cellsOf(states, module, now, goalSkills)) cells.set(cell.skill, cell);
  }

  const order = Object.keys(AREAS.areas);
  const byArea = new Map<string, MosaicCell[]>();
  for (const cell of cells.values()) {
    const list = byArea.get(cell.area) ?? [];
    list.push(cell);
    byArea.set(cell.area, list);
  }
  const rank = (code: string) => {
    const index = order.indexOf(code);
    return index < 0 ? order.length : index;
  };
  const before = map.windowStart === undefined ? null : new Set(map.windowStart.masteredSkills);
  const areas = [...byArea.keys()]
    .sort((a, b) => rank(a) - rank(b) || byCode(a, b))
    .map((code): MosaicArea => {
      const list = (byArea.get(code) ?? []).sort(byDepth);
      return {
        code,
        cells: list,
        goal: goalAreas.get(code) ?? null,
        bar: {
          mastered: list.filter((cell) => cell.shown === "mastered").length,
          review: list.filter((cell) => cell.shown === "review").length,
          practising: list.filter((cell) => cell.shown === "practising").length,
          ready: list.filter((cell) => cell.shown === "ready").length,
        },
        ...countsOf(list, before),
      };
    });

  const all = areas.flatMap((area) => area.cells);
  const partial = { areas, cells, ...countsOf(all, before) };
  const progress: GoalProgress[] = [];
  goal.forEach((item, index) => {
    if (item.item.case === "area") {
      const list = byArea.get(item.item.value) ?? [];
      progress.push({
        kind: "area",
        item: index + 1,
        area: item.item.value,
        mastered: list.filter(masteredCell).length,
        graded: list.filter((cell) => cell.shown !== "rubric" && cell.shown !== "none").length,
        reachable: list.filter(reachableCell).length,
      });
    } else if (item.item.case === "skill") {
      const path = pathTo(partial, item.item.value);
      progress.push({
        kind: "skill",
        item: index + 1,
        skill: item.item.value,
        found: cells.has(item.item.value),
        steps: path.length,
        reachable: path.map((skill) => cells.get(skill)).filter((c) => c && reachableCell(c))
          .length,
      });
    }
  });
  return { ...partial, goal: progress };
}

/** The cells of one module, each skill with a tier, by the module map's rule of the states. */
function cellsOf(
  states: ModuleSkills,
  module: MosaicModule,
  now: Date,
  goalSkills: ReadonlyMap<string, number>,
): MosaicCell[] {
  const { graph, tiers } = module;
  const moduleId = module.manifest.id;
  const full = (id: string) => `${moduleId}/skill/${id}`;
  const onMap = (id: string) =>
    Object.hasOwn(graph.skills, id) && Object.hasOwn(tiers, id) && Number.isInteger(tiers[id]);
  const out: MosaicCell[] = [];
  for (const [id, skill] of mapStates(graph, { skills: states.skills }, now).skills) {
    const area = areaOf(module, id);
    const shown = shownOf(skill);
    const tier = tiers[id];
    if (!onMap(id) || area === null || shown === null || tier === undefined) continue;
    const source = graph.skills[id];
    const teaches = [...new Set(source?.teaches ?? [])];
    out.push({
      skill: full(id),
      module: moduleId,
      id,
      tier,
      area,
      shown,
      open: skill.open,
      noTasks: skill.noTasks,
      anchor: teaches.length > 0,
      teaches,
      prerequisites: (source?.prerequisites ?? []).filter(onMap).map(full),
      // A prerequisite that is no skill of the module is an anchor skill, as on the module map.
      anchorPrerequisites: [
        ...new Set(
          (source?.prerequisites ?? []).filter((other) => !Object.hasOwn(graph.skills, other)),
        ),
      ],
      goal: goalSkills.get(full(id)) ?? null,
    });
  }
  return out;
}

/**
 * The path to a skill: its prerequisites not mastered, however far, and the skill itself unless
 * it is mastered, by tier, module and ID. The walk stops at a prerequisite mastered, at one with no
 * tasks for the learner, which opens the skills after it as one mastered does, and at one with
 * feedback by criteria or not assessed, which holds none of them back. A skill that is no cell has
 * no path.
 */
export function pathTo(mosaic: Pick<Mosaic, "cells">, skill: string): readonly string[] {
  const target = mosaic.cells.get(skill);
  if (target === undefined) return [];
  const seen = new Set<string>();
  const out: MosaicCell[] = [];
  const walk = (cell: MosaicCell) => {
    if (seen.has(cell.skill)) return;
    seen.add(cell.skill);
    if (masteredCell(cell)) return;
    if (cell !== target && (cell.noTasks || cell.shown === "rubric" || cell.shown === "none")) {
      return;
    }
    for (const prerequisite of cell.prerequisites) {
      const before = mosaic.cells.get(prerequisite);
      if (before !== undefined) walk(before);
    }
    out.push(cell);
  };
  walk(target);
  return out.sort(byDepth).map((cell) => cell.skill);
}

/**
 * The cells ringed as on the path to the goal: with a cell selected, the path to it; otherwise
 * the paths to the goal's skills. The skills themselves are not ringed.
 */
export function ringed(mosaic: Mosaic, selected: string | null): ReadonlySet<string> {
  const targets =
    selected !== null && mosaic.cells.has(selected)
      ? [selected]
      : mosaic.goal.flatMap((item) => (item.kind === "skill" ? [item.skill] : []));
  const ring = new Set<string>();
  for (const target of targets) {
    for (const skill of pathTo(mosaic, target)) if (skill !== target) ring.add(skill);
  }
  return ring;
}

/**
 * The initial of each title: its shortest beginning that no other title of the list shares, case
 * aside, its first letter capital; a title that begins another whole stands whole.
 */
export function initials(titles: readonly string[]): string[] {
  const letters = titles.map((title) => [...title.trim()]);
  return letters.map((own, index) => {
    let length = 1;
    const clashes = (n: number) =>
      letters.some(
        (other, j) =>
          j !== index &&
          other.slice(0, n).join("").toLocaleLowerCase() ===
            own.slice(0, n).join("").toLocaleLowerCase(),
      );
    while (length < own.length && (clashes(length) || /\s/.test(own[length - 1] ?? ""))) {
      length += 1;
    }
    const initial = own.slice(0, length).join("").trim();
    return initial.charAt(0).toLocaleUpperCase() + initial.slice(1);
  });
}
