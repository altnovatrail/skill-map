import { expect, test } from "vitest";
import { MODULE } from "./fair-shares.fixture.js";
import {
  cognitiveMap,
  FAIR_SHARES,
  GOAL,
  goalItem,
  MAP,
  MODULES,
  moduleSkills,
  NOW,
  ODD,
  ODD_ONE_OUT,
  ODD_SKILLS,
  skillState,
} from "./mosaic.fixture.js";
import { initials, mosaic, pathTo, ringed } from "./mosaic.js";
import { mosaicCounts } from "./mosaic-counts.js";

const fair = (id: string) => `${MODULE}/skill/${id}`;
const odd = (id: string) => `${ODD}/skill/${id}`;

test("each skill a cell in its area: the package's areas, the graph's own, or the subject's", () => {
  const drawn = mosaic(MODULES, MAP, GOAL, NOW);
  expect(drawn.areas.map((area) => [area.code, area.cells.map((cell) => cell.skill)])).toEqual([
    ["logic", [odd("groups"), odd("odd"), odd("if-then")]],
    [
      "numbers",
      [
        fair("count-objects"),
        fair("equal-groups"),
        fair("halves"),
        fair("quarters"),
        fair("share-with-remainder"),
        odd("liars"),
      ],
    ],
    ["language", [fair("explain-sharing")]],
    ["creativity", [fair("draw-shares")]],
  ]);
});

test("a cell has the module map's state or mark, its anchor and its item of the goal", () => {
  const drawn = mosaic(MODULES, MAP, GOAL, NOW);
  const shown = [...drawn.cells.values()].map((cell) => [
    cell.skill,
    cell.shown,
    cell.anchor,
    cell.goal,
  ]);
  expect(shown).toEqual([
    [fair("count-objects"), "mastered", false, null],
    [fair("draw-shares"), "none", false, null],
    [fair("halves"), "practising", true, null],
    [fair("equal-groups"), "review", false, null],
    [fair("explain-sharing"), "rubric", true, null],
    [fair("share-with-remainder"), "ready", false, null],
    [fair("quarters"), "locked", false, 2],
    [odd("odd"), "mastered", false, null],
    [odd("groups"), "review", false, null],
    [odd("if-then"), "practising", true, null],
    [odd("liars"), "locked", false, null],
  ]);
  expect(drawn.cells.has(odd("untiered"))).toBe(false);
});

test("the counts of each area and of the map: mastered of those with a verdict, the month's gain", () => {
  const drawn = mosaic(MODULES, MAP, GOAL, NOW);
  const logic = drawn.areas[0];
  expect(logic).toMatchObject({
    goal: 1,
    mastered: 2,
    graded: 3,
    byCriteria: 0,
    notAssessed: 0,
    due: 1,
    gain: 2,
    bar: { mastered: 1, review: 1, practising: 1, ready: 0 },
  });
  expect(drawn.areas[1]).toMatchObject({ goal: null, mastered: 2, graded: 6, due: 1, gain: 1 });
  expect(drawn.areas[2]).toMatchObject({ mastered: 0, graded: 0, byCriteria: 1, gain: 0 });
  expect(drawn.areas[3]).toMatchObject({ graded: 0, notAssessed: 1 });
  expect(drawn).toMatchObject({
    mastered: 4,
    graded: 9,
    byCriteria: 1,
    notAssessed: 1,
    due: 2,
    gain: 3,
  });
});

test("without the window's start there is no gain, neither of the map nor of an area", () => {
  const drawn = mosaic(MODULES, cognitiveMap(MAP.modules), [], NOW);
  expect(drawn.gain).toBeNull();
  expect(drawn.areas.map((area) => area.gain)).toEqual([null, null, null, null]);
});

test("how far each item of the goal is: an area its cells, a skill the steps of its path", () => {
  const extra = [...GOAL, goalItem("skill", odd("gone")), goalItem("area", "science")];
  expect(mosaic(MODULES, MAP, extra, NOW).goal).toEqual([
    { kind: "area", item: 1, area: "logic", mastered: 2, graded: 3, reachable: 1 },
    { kind: "skill", item: 2, skill: fair("quarters"), found: true, steps: 2, reachable: 1 },
    { kind: "skill", item: 3, skill: odd("gone"), found: false, steps: 0, reachable: 0 },
    { kind: "area", item: 4, area: "science", mastered: 0, graded: 0, reachable: 0 },
  ]);
});

test("the path: prerequisites not mastered, however far, then the skill, by tier, module and ID", () => {
  const drawn = mosaic(MODULES, MAP, GOAL, NOW);
  // explain-sharing, by criteria, holds quarters back no more than count-objects, mastered.
  expect(pathTo(drawn, fair("quarters"))).toEqual([fair("halves"), fair("quarters")]);
  expect(pathTo(drawn, odd("liars"))).toEqual([odd("if-then"), odd("liars")]);
  expect(pathTo(drawn, fair("count-objects"))).toEqual([]);
  expect(pathTo(drawn, odd("nowhere"))).toEqual([]);
});

test("a prerequisite with no tasks ends the walk as one mastered does; the skill itself stays", () => {
  const map = cognitiveMap([
    moduleSkills(ODD, [
      skillState({ skill: "odd", noTasks: true }),
      skillState({ skill: "groups" }),
      skillState({ skill: "if-then", noTasks: true }),
    ]),
  ]);
  const drawn = mosaic([ODD_ONE_OUT], map, [], NOW);
  expect(pathTo(drawn, odd("if-then"))).toEqual([odd("groups"), odd("if-then")]);
  expect(pathTo(drawn, odd("liars"))).toEqual([odd("liars")]);
});

test("the rings: the path to the selected cell, or else to the goal's skills, never the skill itself", () => {
  const drawn = mosaic(MODULES, MAP, GOAL, NOW);
  expect([...ringed(drawn, null)]).toEqual([fair("halves")]);
  expect([...ringed(drawn, odd("liars"))]).toEqual([odd("if-then")]);
  expect([...ringed(drawn, odd("nowhere"))]).toEqual([fair("halves")]);
});

test("a module stands once, by the first record of the answer and the first graph of its ID", () => {
  const twice = cognitiveMap([
    ODD_SKILLS,
    moduleSkills(ODD, [skillState({ skill: "odd" }), skillState({ skill: "groups" })]),
  ]);
  const shadow = { ...ODD_ONE_OUT, tiers: { odd: 1 } };
  const drawn = mosaic([ODD_ONE_OUT, shadow], twice, [], NOW);
  expect(drawn.cells.get(odd("odd"))?.shown).toBe("mastered");
  expect(drawn.cells.size).toBe(4);
});

test("a module without its graph, and an area code the list does not know, stand as they can", () => {
  const unknown = {
    ...FAIR_SHARES,
    areas: { ...FAIR_SHARES.areas, quarters: "astronomy", halves: "" },
  };
  const drawn = mosaic([unknown], MAP, [], NOW);
  expect(drawn.cells.has(odd("odd"))).toBe(false);
  // An unknown code gives way to the subject's area, and an empty one too.
  expect(drawn.cells.get(fair("quarters"))?.area).toBe("numbers");
  expect(drawn.cells.get(fair("halves"))?.area).toBe("numbers");
});

test("with no area the list knows anywhere, a skill stands in the area its package names", () => {
  const strange = {
    ...FAIR_SHARES,
    manifest: { ...FAIR_SHARES.manifest, subject: "astronomy" },
    areas: { quarters: "stars" },
  } as unknown as typeof FAIR_SHARES;
  const drawn = mosaic([strange], MAP, [], NOW);
  expect(drawn.areas.map((area) => area.code)).toEqual(["stars"]);
});

test("an empty map has no area and no count", () => {
  const drawn = mosaic(MODULES, cognitiveMap([]), [], NOW);
  expect(drawn.areas).toEqual([]);
  expect(drawn).toMatchObject({ mastered: 0, graded: 0, gain: null });
});

test("./mosaic-counts gives the mosaic's counts, its areas' and its goal's, without the cells", () => {
  const counts = mosaicCounts(MODULES, MAP, GOAL, NOW);
  expect(counts).toMatchObject({ mastered: 4, graded: 9, byCriteria: 1, due: 2, gain: 3 });
  expect(counts.areas[0]).toEqual({
    code: "logic",
    goal: 1,
    mastered: 2,
    graded: 3,
    byCriteria: 0,
    notAssessed: 0,
    due: 1,
    gain: 2,
  });
  expect(counts.goal).toEqual(mosaic(MODULES, MAP, GOAL, NOW).goal);
  expect("cells" in counts).toBe(false);
});

test("an initial is the shortest beginning of a title no other shares", () => {
  expect(
    initials(["Logic and reasoning", "Numbers and counting", "Language and speech", "Creativity"]),
  ).toEqual(["Lo", "N", "La", "C"]);
  expect(initials(["Space and shapes", "Strategy", "Nature and science", "Numbers"])).toEqual([
    "Sp",
    "St",
    "Na",
    "Nu",
  ]);
  expect(initials(["Пространство и фигуры", "Природа и наука", "Язык и речь"])).toEqual([
    "Про",
    "При",
    "Я",
  ]);
  expect(initials(["Art", "art and craft"])).toEqual(["Art", "Art a"]);
});
