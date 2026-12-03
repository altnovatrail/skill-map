import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { expect, test } from "vitest";
import { NOW } from "../src/core/fair-shares.fixture.ts";
import { mosaic } from "../src/core/mosaic.ts";
import { mosaicData, type PageGraph } from "./mosaic-data.ts";

const graph: SkillGraph = {
  skills: {
    a: { title: "A", assessability: "verdict", area: "logic" },
    b: { title: "B", assessability: "verdict", prerequisites: ["a"] },
    c: { title: "C", assessability: "verdict", prerequisites: ["b"] },
  },
} as unknown as SkillGraph;
const choice = (id: string): PageGraph => ({
  graph,
  tiers: { a: 1, b: 2, c: 3 },
  areas: { b: "numbers" },
  manifest: {
    id,
    subject: "mathematics",
    languages: { explanation: "en" },
    bands: [{ id: "b1" }],
  } as unknown as Manifest,
});

test("the first slice's modules alone, each in the preset's state, with the month and the goal", () => {
  const data = mosaicData(
    [choice("novatrail/olympiad-math"), choice("example/other")],
    { preset: "on-the-way", month: true, goal: "two", tutor: false },
    NOW,
  );
  expect(data.modules.map((module) => module.manifest.id)).toEqual(["novatrail/olympiad-math"]);
  const drawn = mosaic(data.modules, data.cognitiveMap, data.goal, NOW);
  expect([...drawn.cells.values()].map((cell) => [cell.id, cell.area, cell.shown])).toEqual([
    ["a", "logic", "review"],
    ["b", "numbers", "practising"],
    ["c", "numbers", "locked"],
  ]);
  expect(data.cognitiveMap.windowStart?.masteredSkills).toEqual([]);
  expect(drawn.gain).toBe(1);
  expect(data.goal.map((item) => item.item.value)).toEqual([
    "logic",
    "novatrail/olympiad-math/skill/c",
  ]);
});

test("without the month there is no start, and without the goal no item", () => {
  const only = [choice("novatrail/olympiad-math")];
  const data = mosaicData(
    only,
    { preset: "mastered", month: false, goal: "none", tutor: false },
    NOW,
  );
  expect(data.cognitiveMap.windowStart).toBeUndefined();
  expect(data.goal).toEqual([]);
  const none = mosaicData(
    only,
    { preset: "mastered", month: false, goal: "two", tutor: false },
    NOW,
  );
  expect(none.goal.map((item) => item.item.case)).toEqual(["area"]);
});

test("a full goal takes a skill ready to start third; with the tutor two skills have no tasks", () => {
  const wide: PageGraph = {
    ...choice("novatrail/olympiad-math"),
    graph: {
      skills: {
        a: { title: "A", assessability: "verdict" },
        b: { title: "B", assessability: "verdict", prerequisites: ["a"] },
        c: { title: "C", assessability: "verdict", prerequisites: ["a"] },
        d: { title: "D", assessability: "verdict", prerequisites: ["a"] },
        e: { title: "E", assessability: "verdict", prerequisites: ["d"] },
      },
    } as unknown as SkillGraph,
    tiers: { a: 1, b: 2, c: 2, d: 2, e: 3 },
  };
  const states = (data: ReturnType<typeof mosaicData>) =>
    [...mosaic(data.modules, data.cognitiveMap, data.goal, NOW).cells.values()].map((cell) => [
      cell.id,
      cell.shown,
    ]);
  const plain = mosaicData(
    [wide],
    { preset: "new", month: false, goal: "full", tutor: false },
    NOW,
  );
  expect(states(plain)).toEqual([
    ["a", "ready"],
    ["b", "locked"],
    ["c", "locked"],
    ["d", "locked"],
    ["e", "locked"],
  ]);
  expect(plain.goal.map((item) => item.item.value)).toEqual([
    "logic",
    "novatrail/olympiad-math/skill/b",
    "novatrail/olympiad-math/skill/a",
  ]);
  const onTheWay = { preset: "on-the-way", month: false, goal: "two", tutor: true } as const;
  const tutored = mosaicData([wide], onTheWay, NOW);
  const before = mosaicData([wide], { ...onTheWay, tutor: false }, NOW);
  const changed = states(tutored).filter(
    ([id, shown]) => states(before).find(([other]) => other === id)?.[1] !== shown,
  );
  expect(changed.every(([, shown]) => shown === "no-tasks" || shown === "ready")).toBe(true);
  expect(changed.some(([, shown]) => shown === "no-tasks")).toBe(true);
});

test("a full goal of a skill mastered since takes the first skill mastered third", () => {
  const data = mosaicData(
    [choice("novatrail/olympiad-math")],
    { preset: "on-the-way", month: false, goal: "mastered", tutor: false },
    NOW,
  );
  const drawn = mosaic(data.modules, data.cognitiveMap, data.goal, NOW);
  const third = data.goal[2]?.item.value ?? "";
  expect(data.goal).toHaveLength(3);
  expect(drawn.cells.get(third)?.shown).toBe("review");
  expect(drawn.cells.get(third)?.goal).toBe(3);
});
