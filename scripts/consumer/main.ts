// What a consumer writes, type-checked by scripts/consumer.ts against the package as npm pack makes
// it: never built, and never checked by the repository's own programs.
import "@altnovatrail/skill-map";
import type { GetSkillMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type {
  NovatrailSkillMap,
  SkillChoose,
  SkillChooseEvent,
  SkillExamples,
  SkillMapView,
  SkillOpen,
  SkillOpenEvent,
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

// A card opened tells its skill, and the consumer gives that skill's examples.
map.addEventListener("skillopen", (event) => {
  const opened: SkillOpenEvent = event;
  const examples: SkillExamples = {
    skill: opened.detail.skill,
    state: "loading",
    tasks: [
      {
        lang: "en",
        statement: [
          { text: "Share seven sweets." },
          { picture: null, alt: "Seven sweets", width: 288, height: 90 },
        ],
      },
    ],
  };
  map.examples = examples;
  map.examples = { ...examples, state: "ready", tasks: [] };
});
document.addEventListener("skillopen", (event) => {
  const detail: SkillOpen = event.detail;
  console.log(detail.skill);
});
map.examples = null;
// @ts-expect-error The state is loading or ready.
map.examples = { skill: "", state: "done", tasks: [] };
// @ts-expect-error A picture's part names what it shows.
map.examples = { skill: "", state: "ready", tasks: [{ lang: "en", statement: [{ picture: "" }] }] };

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
import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type {
  MosaicModule,
  NovatrailSkillMosaic,
  SkillSelect,
  SkillSelectEvent,
} from "@altnovatrail/skill-map/mosaic";
import { type MosaicCounts, mosaicCounts } from "@altnovatrail/skill-map/mosaic-counts";

declare const cognitiveMap: GetCognitiveMapResponse;

const modules: MosaicModule[] = [{ manifest, graph, tiers: { "count-objects": 1 }, areas: {} }];
const mosaic: NovatrailSkillMosaic = document.createElement("novatrail-skill-mosaic");
mosaic.modules = modules;
mosaic.cognitiveMap = cognitiveMap;
mosaic.cognitiveMap = null;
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
// A skill's window: the practice by the module map's event.
mosaic.addEventListener("skillchoose", (event) => {
  const skill: string = event.detail.skill;
  console.log(skill);
});
// @ts-expect-error The mosaic has no goal.
mosaic.goal = [];
// @ts-expect-error The map is the contract's answer, not any object.
mosaic.cognitiveMap = { modules: [] };
// @ts-expect-error The detail is read only.
document.addEventListener("skillselect", (event) => (event.detail.skill = null));

// The counts of the mosaic, for the title line: the same data in.
const counts: MosaicCounts = mosaicCounts(modules, cognitiveMap, new Date());
const gain: number | null = counts.gain;
console.log(gain, counts.areas[0]?.code);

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
weekMap.goal = "logic";
weekMap.goal = null;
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
// @ts-expect-error The goal is one area's code, not the items of Profile.goal.
weekMap.goal = [];
// @ts-expect-error The detail is read only.
document.addEventListener("areaselect", (event) => (event.detail.area = "logic"));

const weekly: WeekCounts = weekCounts(modules, week, weekBefore ?? null, "logic", new Date());
const gained: readonly string[] | null = weekly.gained;
const marked: boolean | undefined = weekly.areas[0]?.isGoal;
console.log(gained?.length, weekly.mastered, weekly.areas[0]?.gained, marked);
// @ts-expect-error An area tells the goal's by isGoal, not by the number of an item.
console.log(weekly.areas[0]?.goal);
