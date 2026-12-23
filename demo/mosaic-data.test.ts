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

test("the mosaic's modules alone, each in the preset's state, with the month", () => {
  const data = mosaicData(
    [choice("novatrail/olympiad-tasks-1"), choice("example/other")],
    { preset: "on-the-way", month: true, tutor: false },
    NOW,
  );
  expect(data.modules.map((module) => module.manifest.id)).toEqual(["novatrail/olympiad-tasks-1"]);
  const drawn = mosaic(data.modules, data.cognitiveMap, NOW);
  expect([...drawn.cells.values()].map((cell) => [cell.id, cell.area, cell.shown])).toEqual([
    ["a", "logic", "review"],
    ["b", "numbers", "practising"],
    ["c", "numbers", "locked"],
  ]);
  expect(data.cognitiveMap.windowStart?.masteredSkills).toEqual([]);
  expect(drawn.gain).toBe(1);
  expect("goal" in data).toBe(false);
});

test("without the month there is no start", () => {
  const data = mosaicData(
    [choice("novatrail/olympiad-tasks-1")],
    { preset: "mastered", month: false, tutor: false },
    NOW,
  );
  expect(data.cognitiveMap.windowStart).toBeUndefined();
});

test("with the tutor two skills have no tasks", () => {
  const wide: PageGraph = {
    ...choice("novatrail/olympiad-tasks-1"),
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
    [...mosaic(data.modules, data.cognitiveMap, NOW).cells.values()].map((cell) => [
      cell.id,
      cell.shown,
    ]);
  const plain = mosaicData([wide], { preset: "new", month: false, tutor: false }, NOW);
  expect(states(plain)).toEqual([
    ["a", "ready"],
    ["b", "locked"],
    ["c", "locked"],
    ["d", "locked"],
    ["e", "locked"],
  ]);
  const onTheWay = { preset: "on-the-way", month: false, tutor: true } as const;
  const tutored = mosaicData([wide], onTheWay, NOW);
  const before = mosaicData([wide], { ...onTheWay, tutor: false }, NOW);
  const changed = states(tutored).filter(
    ([id, shown]) => states(before).find(([other]) => other === id)?.[1] !== shown,
  );
  expect(changed.every(([, shown]) => shown === "needs-tutor" || shown === "ready")).toBe(true);
  expect(changed.some(([, shown]) => shown === "needs-tutor")).toBe(true);
});
