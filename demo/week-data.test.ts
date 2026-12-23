import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { expect, test } from "vitest";
import { NOW } from "../src/core/fair-shares.fixture.ts";
import { weekCounts } from "../src/core/mosaic-counts.ts";
import type { PageGraph } from "./mosaic-data.ts";
import { mondayOf, weekData } from "./week-data.ts";

const graph: SkillGraph = {
  skills: {
    a: { title: "A", assessability: "verdict", area: "logic" },
    b: { title: "B", assessability: "verdict", prerequisites: ["a"] },
    c: { title: "C", assessability: "verdict", area: "logic" },
    d: { title: "D", assessability: "verdict", prerequisites: ["b"] },
  },
} as unknown as SkillGraph;
const choice = (id: string): PageGraph => ({
  graph,
  tiers: { a: 1, b: 2, c: 1, d: 3 },
  areas: { b: "numbers", d: "numbers" },
  manifest: {
    id,
    subject: "mathematics",
    languages: { explanation: "en" },
    bands: [{ id: "b1" }],
  } as unknown as Manifest,
});
const CHOICES = [choice("novatrail/olympiad-tasks-1"), choice("example/other")];
const skill = (id: string) => `novatrail/olympiad-tasks-1/skill/${id}`;

test("a week begins at midnight on the Monday of the device's week", () => {
  expect(mondayOf(NOW)).toBe("2026-11-02T00:00:00.000Z");
  expect(mondayOf(new Date("2026-11-02T00:00:00Z"))).toBe("2026-11-02T00:00:00.000Z");
  expect(mondayOf(new Date("2026-11-08T23:59:59Z"))).toBe("2026-11-02T00:00:00.000Z");
});

test("the week the mosaic stands in, the week before it short of the first three cells mastered", () => {
  const data = weekData(CHOICES, "mastered", "gained", NOW);
  expect(data.modules.map((module) => module.manifest.id)).toEqual(["novatrail/olympiad-tasks-1"]);
  const counts = weekCounts(data.modules, data.week, data.previousWeek, "logic", NOW);
  expect(counts.mastered).toBe(4);
  expect(counts.areas.map((area) => [area.code, area.isGoal])).toEqual([
    ["logic", true],
    ["numbers", false],
  ]);
  expect(counts.gained).toEqual([skill("a"), skill("c"), skill("b")]);
  // A preset with fewer cells mastered rings as many as it has.
  const few = weekData(CHOICES, "on-the-way", "gained", NOW);
  expect(weekCounts(few.modules, few.week, few.previousWeek, null, NOW).gained).toEqual([
    skill("a"),
    skill("c"),
  ]);
  expect(data.previousWeek?.beginsAt?.seconds).toBe(
    BigInt(Date.parse("2026-10-26T00:00:00Z") / 1000),
  );
});

test("a week with nothing new has the same week before it; the first has none", () => {
  const quiet = weekData(CHOICES, "on-the-way", "quiet", NOW);
  expect(quiet.previousWeek?.modules).toEqual(quiet.week.modules);
  expect(weekCounts(quiet.modules, quiet.week, quiet.previousWeek, null, NOW).gained).toEqual([]);
  const first = weekData(CHOICES, "on-the-way", "first", NOW);
  expect(first.previousWeek).toBeNull();
  expect(weekCounts(first.modules, first.week, null, null, NOW).gained).toBeNull();
});
