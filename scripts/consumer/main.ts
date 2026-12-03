// What a consumer writes, type-checked by scripts/consumer.ts against the package as npm pack makes
// it: never built, and never checked by the repository's own programs.
import "@altnovatrail/skill-map";
import type { GetSkillMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type {
  NovatrailSkillMap,
  SkillChoose,
  SkillChooseEvent,
  SkillMapView,
} from "@altnovatrail/skill-map";
import { type SkillStatus, skillStates } from "@altnovatrail/skill-map/states";
import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";

declare const graph: SkillGraph;
declare const manifest: Manifest;
declare const skillMap: GetSkillMapResponse;

// The element's name gives the element's type.
const map: NovatrailSkillMap = document.createElement("novatrail-skill-map");
map.graph = graph;
map.tiers = { "count-objects": 1 };
map.manifest = manifest;
map.skillMap = skillMap;
map.skillMap = null;
const view: SkillMapView = "learner";
map.setAttribute("view", view);

// The event's type holds on the element and on the document alike.
map.addEventListener("skillchoose", (event) => {
  const chosen: SkillChooseEvent = event;
  const skill: string = chosen.detail.skill;
  console.log(skill);
});
document.addEventListener("skillchoose", (event) => {
  const detail: SkillChoose = event.detail;
  console.log(detail.skill);
});

// @ts-expect-error The state is the contract's answer, not any object.
map.skillMap = { skills: [] };
// @ts-expect-error A tier is a number.
map.tiers = { "count-objects": "1" };
// @ts-expect-error The detail is read only.
document.addEventListener("skillchoose", (event) => (event.detail.skill = ""));

// The rule of the states, for the module card: the same data in, a state or a mark per skill out.
const statuses: ReadonlyMap<string, SkillStatus> = skillStates(graph, skillMap, new Date());
const shown: SkillStatus | undefined = statuses.get("count-objects");
console.log(shown);
// @ts-expect-error The card has the answer: a map without state is the element's alone.
skillStates(graph, null, new Date());
// @ts-expect-error A state is one of the seven values, not any word.
const word: SkillStatus = "open";
console.log(word);

// The mosaic of areas: its name gives its type, its properties the contract's types, and its event
// holds on the element and on the document alike.
import "@altnovatrail/skill-map/mosaic";
import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type {
  GoalAction,
  MosaicModule,
  NovatrailSkillMosaic,
  SkillGoal,
  SkillGoalEvent,
  SkillSelect,
  SkillSelectEvent,
} from "@altnovatrail/skill-map/mosaic";
import { type MosaicCounts, mosaicCounts } from "@altnovatrail/skill-map/mosaic-counts";

declare const cognitiveMap: GetCognitiveMapResponse;
declare const goal: GoalItem[];

const modules: MosaicModule[] = [{ manifest, graph, tiers: { "count-objects": 1 }, areas: {} }];
const mosaic: NovatrailSkillMosaic = document.createElement("novatrail-skill-mosaic");
mosaic.modules = modules;
mosaic.cognitiveMap = cognitiveMap;
mosaic.cognitiveMap = null;
mosaic.goal = goal;
mosaic.selected = "example/fair-shares/skill/halves";
mosaic.selected = null;
mosaic.addEventListener("skillselect", (event) => {
  const selected: SkillSelectEvent = event;
  const skill: string | null = selected.detail.skill;
  console.log(skill);
});
document.addEventListener("skillselect", (event) => {
  const detail: SkillSelect = event.detail;
  console.log(detail.skill);
});
// A skill's window: the practice by the module map's event, the goal's star by its own.
mosaic.setAttribute("goal-edit", "open");
mosaic.addEventListener("skillchoose", (event) => {
  const skill: string = event.detail.skill;
  console.log(skill);
});
mosaic.addEventListener("skillgoal", (event) => {
  const asked: SkillGoalEvent = event;
  const action: GoalAction = asked.detail.action;
  console.log(asked.detail.skill, action);
});
document.addEventListener("skillgoal", (event) => {
  const detail: SkillGoal = event.detail;
  console.log(detail.action);
});
// @ts-expect-error An action of the star is one of three, not any word.
const toggled: GoalAction = "toggle";
console.log(toggled);
// @ts-expect-error The map is the contract's answer, not any object.
mosaic.cognitiveMap = { modules: [] };
// @ts-expect-error The detail is read only.
document.addEventListener("skillselect", (event) => (event.detail.skill = null));

// The counts of the mosaic, for the title line and the goal bar: the same data in.
const counts: MosaicCounts = mosaicCounts(modules, cognitiveMap, goal, new Date());
const gain: number | null = counts.gain;
console.log(gain, counts.areas[0]?.code, counts.goal[0]?.kind);

// The map of a week: its name gives its type, its properties the contract's types, and its event
// holds on the element and on the document alike; the week's counts take the same data.
import "@altnovatrail/skill-map/week";
import type { HistoryWeek } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { type WeekCounts, weekCounts } from "@altnovatrail/skill-map/mosaic-counts";
import type {
  AreaSelect,
  AreaSelectEvent,
  NovatrailSkillWeek,
  MosaicModule as WeekModule,
} from "@altnovatrail/skill-map/week";

declare const week: HistoryWeek;
declare const weekBefore: HistoryWeek | undefined;

const weekModules: WeekModule[] = modules;
const weekMap: NovatrailSkillWeek = document.createElement("novatrail-skill-week");
weekMap.modules = weekModules;
weekMap.week = week;
weekMap.previousWeek = weekBefore ?? null;
weekMap.goal = goal;
weekMap.area = "logic";
weekMap.area = null;
weekMap.week = null;
weekMap.addEventListener("areaselect", (event) => {
  const pressed: AreaSelectEvent = event;
  const area: string = pressed.detail.area;
  console.log(area);
});
document.addEventListener("areaselect", (event) => {
  const detail: AreaSelect = event.detail;
  console.log(detail.area);
});
// @ts-expect-error The week is the contract's, not any object.
weekMap.week = { modules: [] };
// @ts-expect-error The detail is read only.
document.addEventListener("areaselect", (event) => (event.detail.area = "logic"));

const weekly: WeekCounts = weekCounts(modules, week, weekBefore ?? null, goal, new Date());
const gained: readonly string[] | null = weekly.gained;
console.log(gained?.length, weekly.mastered, weekly.areas[0]?.gained);
