import { expect, test } from "vitest";
import {
  GOAL,
  historyWeek,
  LAST_WEEK,
  MODULES,
  moduleSkills,
  NOW,
  ODD,
  skillState,
  THIS_WEEK,
  timestamp,
} from "./mosaic.fixture.js";
import { weekCounts } from "./mosaic-counts.js";
import { weekEnd, weekMap } from "./week.js";

// The map of a week of the history: the mosaic at the week's end, by the mosaic's rule, and the
// cells mastered in the week against the week before.

const MODULE = "example/fair-shares";
const fair = (id: string) => `${MODULE}/skill/${id}`;
const odd = (id: string) => `${ODD}/skill/${id}`;

test("a past week is read an hour before seven days after it begins; the current one at the device's time", () => {
  expect(weekEnd(LAST_WEEK, NOW).toISOString()).toBe("2026-11-01T23:00:00.000Z");
  expect(weekEnd(THIS_WEEK, NOW)).toBe(NOW);
  expect(weekEnd({ modules: [] }, NOW)).toBe(NOW);
  const nanos = { ...LAST_WEEK, beginsAt: timestamp("2026-10-26T00:00:00Z", 2_500_000) };
  expect(weekEnd(nanos, NOW).toISOString()).toBe("2026-11-01T23:00:00.002Z");
});

test("a week's cells stand in their state of that week, a review read against the week's end", () => {
  const { mosaic } = weekMap(MODULES, LAST_WEEK, null, NOW);
  const shown = (skill: string) => mosaic.cells.get(skill)?.shown;
  // Due on 4 November, after the week ended: then it was mastered, now it is due.
  expect(shown(fair("count-objects"))).toBe("mastered");
  expect(
    weekMap(MODULES, { ...LAST_WEEK, beginsAt: undefined }, null, NOW).mosaic.cells.get(
      fair("count-objects"),
    )?.shown,
  ).toBe("review");
  expect(shown(fair("equal-groups"))).toBe("practising");
  expect(shown(odd("odd"))).toBe("practising");
  expect(shown(odd("groups"))).toBe("mastered");
  expect(shown(fair("draw-shares"))).toBe("none");
});

test("the cells mastered in a week are those mastered at its end and not at the week before's", () => {
  const { mosaic, gained } = weekMap(MODULES, THIS_WEEK, LAST_WEEK, NOW);
  // groups, mastered before and due now, is no new skill; odd and equal-groups are, in the
  // mosaic's order: logic first, then numbers.
  expect(gained).toEqual([odd("odd"), fair("equal-groups")]);
  expect(mosaic.areas.map((area) => [area.code, area.mastered, area.graded])).toEqual([
    ["logic", 2, 3],
    ["numbers", 2, 6],
    ["language", 0, 0],
    ["creativity", 0, 0],
  ]);
  expect(mosaic.gain).toBeNull();
});

test("a week with nothing new gives none, and the first week of the answer gives no list at all", () => {
  expect(weekMap(MODULES, THIS_WEEK, THIS_WEEK, NOW).gained).toEqual([]);
  expect(weekMap(MODULES, THIS_WEEK, null, NOW).gained).toBeNull();
});

test("a skill lost and mastered again, or one with no state the week before, counts as new", () => {
  const before = historyWeek("2026-10-26T00:00:00Z", [
    moduleSkills(MODULE, [skillState({ skill: "count-objects", evidenceCount: 9 })]),
  ]);
  const { gained } = weekMap(MODULES, THIS_WEEK, before, NOW);
  expect(gained).toEqual([odd("groups"), odd("odd"), fair("count-objects"), fair("equal-groups")]);
});

test("./mosaic-counts gives the week's counts: the map's, each area's and what the week gave", () => {
  const counts = weekCounts(MODULES, THIS_WEEK, LAST_WEEK, GOAL, NOW);
  expect(counts).toMatchObject({
    mastered: 4,
    graded: 9,
    byCriteria: 1,
    notAssessed: 1,
    due: 2,
    gained: [odd("odd"), fair("equal-groups")],
  });
  expect(counts).not.toHaveProperty("gain");
  expect(counts.areas).toEqual([
    {
      code: "logic",
      isGoal: true,
      mastered: 2,
      graded: 3,
      byCriteria: 0,
      notAssessed: 0,
      due: 1,
      gained: [odd("odd")],
    },
    {
      code: "numbers",
      isGoal: false,
      mastered: 2,
      graded: 6,
      byCriteria: 0,
      notAssessed: 0,
      due: 1,
      gained: [fair("equal-groups")],
    },
    {
      code: "language",
      isGoal: false,
      mastered: 0,
      graded: 0,
      byCriteria: 1,
      notAssessed: 0,
      due: 0,
      gained: [],
    },
    {
      code: "creativity",
      isGoal: false,
      mastered: 0,
      graded: 0,
      byCriteria: 0,
      notAssessed: 1,
      due: 0,
      gained: [],
    },
  ]);
  const first = weekCounts(MODULES, LAST_WEEK, null, null, NOW);
  expect(first.gained).toBeNull();
  expect(first.areas.map((area) => area.gained)).toEqual([null, null, null, null]);
  expect(first.mastered).toBe(2);
});

test("the week's counts mark the goal's one area alone, and none with no goal or an unknown code", () => {
  const marked = (goal: string | null) =>
    weekCounts(MODULES, THIS_WEEK, LAST_WEEK, goal, NOW)
      .areas.filter((area) => area.isGoal)
      .map((area) => area.code);
  expect(marked("numbers")).toEqual(["numbers"]);
  expect(marked(GOAL)).toEqual(["logic"]);
  expect(marked(null)).toEqual([]);
  expect(marked("")).toEqual([]);
  expect(marked("science")).toEqual([]);
});
