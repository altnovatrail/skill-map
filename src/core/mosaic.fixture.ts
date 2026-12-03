// A synthetic cognitive map of two modules: example/fair-shares of the module map's example, its
// areas as its package gives them, and example/odd-one-out, a package before areas whose graph
// names them itself, one skill falling to its subject's area. No learner's data: every value is
// made up.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type {
  GetCognitiveMapResponse,
  HistoryWeek,
  ModuleSkills,
  SkillState,
} from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";
import {
  GRAPH,
  MODULE,
  NOW,
  SKILL_MAP,
  skillState,
  TIERS,
  timestamp,
} from "./fair-shares.fixture.js";
import type { MosaicModule } from "./mosaic.js";

export { NOW, skillState, timestamp };

/** The second module. */
export const ODD = "example/odd-one-out";

/** The open view of a manifest, with what the mosaic reads of it. */
export function manifest(id: string, lang: string, title: string): Manifest {
  return {
    id,
    title,
    subject: "mathematics",
    languages: { explanation: lang },
  } as unknown as Manifest;
}

export const FAIR_SHARES: MosaicModule = {
  manifest: manifest(MODULE, "en", "Fair shares"),
  graph: GRAPH,
  tiers: TIERS,
  areas: {
    "count-objects": "numbers",
    "draw-shares": "creativity",
    halves: "numbers",
    "equal-groups": "numbers",
    "explain-sharing": "language",
    "share-with-remainder": "numbers",
    quarters: "numbers",
  },
};

const ODD_GRAPH: SkillGraph = {
  skills: {
    odd: { title: "Лишний", assessability: "verdict", area: "logic" },
    groups: { title: "Группы", assessability: "verdict", area: "logic" },
    "if-then": {
      title: "Если — то",
      assessability: "verdict",
      area: "logic",
      prerequisites: ["odd", "groups"],
      teaches: ["core.logical-reasoning"],
    },
    liars: { title: "Правда и ложь", assessability: "verdict", prerequisites: ["if-then"] },
    untiered: { title: "Без яруса", assessability: "verdict", area: "logic" },
  },
} as unknown as SkillGraph;

export const ODD_ONE_OUT: MosaicModule = {
  manifest: manifest(ODD, "ru", "Лишний"),
  graph: ODD_GRAPH,
  tiers: { odd: 1, groups: 1, "if-then": 2, liars: 3 },
  areas: {},
};

/** The state of a module's skills, as GetCognitiveMap gives it. */
export function moduleSkills(moduleId: string, skills: readonly SkillState[]): ModuleSkills {
  return {
    $typeName: "novatrail.api.v1.ModuleSkills",
    moduleId,
    packageDigest: `sha256:${"0".repeat(64)}`,
    skills: [...skills],
  };
}

/** An answer of GetCognitiveMap, with the skills mastered at the window's start or none. */
export function cognitiveMap(
  modules: readonly ModuleSkills[],
  masteredThen?: readonly string[],
): GetCognitiveMapResponse {
  return {
    $typeName: "novatrail.api.v1.GetCognitiveMapResponse",
    modules: [...modules],
    ...(masteredThen === undefined
      ? {}
      : {
          windowStart: {
            $typeName: "novatrail.api.v1.WindowStart",
            masteredSkills: [...masteredThen],
          },
        }),
  };
}

export const ODD_SKILLS = moduleSkills(ODD, [
  skillState({ skill: "odd", evidenceCount: 6, masteryBand: "b1" }),
  skillState({ skill: "groups", evidenceCount: 5, masteryBand: "b1", reviewDue: true }),
  skillState({ skill: "if-then", evidenceCount: 2 }),
]);

/** The synthetic map: count-objects was mastered at the window's start, the rest since. */
export const MAP = cognitiveMap(
  [moduleSkills(MODULE, SKILL_MAP.skills), ODD_SKILLS],
  [`${MODULE}/skill/count-objects`],
);

/** An item of the goal for the tutor. */
export function goalItem(kind: "area" | "skill", value: string): GoalItem {
  return { $typeName: "novatrail.api.v1.GoalItem", item: { case: kind, value } } as GoalItem;
}

/** The goal: the area of logic first, the skill quarters second. */
export const GOAL = [goalItem("area", "logic"), goalItem("skill", `${MODULE}/skill/quarters`)];

export const MODULES = [FAIR_SHARES, ODD_ONE_OUT];

/** A week of GetMapHistory, from midnight on a Monday, with the state of its modules. */
export function historyWeek(begins: string, modules: readonly ModuleSkills[]): HistoryWeek {
  return {
    $typeName: "novatrail.api.v1.HistoryWeek",
    beginsAt: timestamp(begins),
    modules: [...modules],
  };
}

/**
 * The week before NOW's: count-objects mastered, its review falling due on the Wednesday after the
 * week ended; equal-groups and odd still in progress; groups mastered, its review not yet due.
 */
export const LAST_WEEK = historyWeek("2026-10-26T00:00:00Z", [
  moduleSkills(MODULE, [
    skillState({
      skill: "count-objects",
      evidenceCount: 8,
      masteryBand: "b1",
      reviewDate: timestamp("2026-11-04T00:00:00Z"),
    }),
    skillState({ skill: "halves", evidenceCount: 2 }),
    skillState({ skill: "equal-groups", evidenceCount: 5 }),
    skillState({ skill: "share-with-remainder" }),
    skillState({ skill: "quarters" }),
  ]),
  moduleSkills(ODD, [
    skillState({ skill: "odd", evidenceCount: 3 }),
    skillState({ skill: "groups", evidenceCount: 5, masteryBand: "b1" }),
    skillState({ skill: "if-then" }),
  ]),
]);

/** NOW's week, the current one: the map of the request, MAP's. */
export const THIS_WEEK = historyWeek("2026-11-02T00:00:00Z", MAP.modules);
