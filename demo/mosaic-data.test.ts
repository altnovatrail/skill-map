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
    "on-the-way",
    true,
    true,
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
  const data = mosaicData([choice("novatrail/olympiad-math")], "mastered", false, false, NOW);
  expect(data.cognitiveMap.windowStart).toBeUndefined();
  expect(data.goal).toEqual([]);
  const none = mosaicData([choice("novatrail/olympiad-math")], "mastered", false, true, NOW);
  expect(none.goal.map((item) => item.item.case)).toEqual(["area"]);
});
