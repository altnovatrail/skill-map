import type { SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { expect, test } from "vitest";
import { MODULE, SKILL_MAP } from "./fair-shares.fixture.js";
import {
  cognitiveMap,
  FAIR_SHARES,
  MAP,
  MODULES,
  moduleSkills,
  NOW,
  ODD,
  ODD_ONE_OUT,
  ODD_SKILLS,
} from "./mosaic.fixture.js";
import { mosaic } from "./mosaic.js";
import { type Placing, placeWindow, practiceOf, skillWindow } from "./skill-window.js";

const fair = (id: string) => `${MODULE}/skill/${id}`;
const odd = (id: string) => `${ODD}/skill/${id}`;
const drawn = mosaic(MODULES, MAP, NOW);

test("a locked skill: its path, what it builds on, and a practice that does nothing", () => {
  const window = skillWindow(drawn, fair("quarters"));
  expect(window).toEqual({
    cell: drawn.cells.get(fair("quarters")),
    teaches: [],
    path: [fair("halves")],
    buildsOn: [fair("explain-sharing"), fair("halves")],
    anchorsBefore: [],
    opens: [],
    practice: "locked",
  });
});

test("a skill ready to start: its anchor prerequisite and its practice", () => {
  expect(skillWindow(drawn, fair("share-with-remainder"))).toMatchObject({
    path: [],
    buildsOn: [fair("equal-groups")],
    anchorsBefore: [{ id: "core.multiplication-table", taughtBy: [] }],
    practice: "practise",
  });
});

test("what a skill teaches and what it opens in its module", () => {
  expect(skillWindow(drawn, odd("if-then"))).toMatchObject({
    teaches: [{ id: "core.logical-reasoning", taughtBy: [] }],
    path: [],
    buildsOn: [odd("groups"), odd("odd")],
    opens: [odd("liars")],
    practice: "practise",
  });
});

test("across the modules: the other skills that teach the same anchor skill, and those built on it", () => {
  const graph = ODD_ONE_OUT.graph as SkillGraph & { skills: Record<string, object> };
  const linked = {
    ...ODD_ONE_OUT,
    graph: {
      skills: {
        ...graph.skills,
        odd: { ...graph.skills.odd, teaches: ["core.fractions-of-a-whole"] },
        liars: {
          ...graph.skills.liars,
          prerequisites: ["if-then", "core.fractions-of-a-whole"],
        },
      },
    } as unknown as SkillGraph,
  };
  const map = mosaic([FAIR_SHARES, linked], MAP, NOW);
  expect(skillWindow(map, fair("halves"))).toMatchObject({
    teaches: [{ id: "core.fractions-of-a-whole", taughtBy: [odd("odd")] }],
    opens: [fair("quarters"), odd("liars")],
  });
  expect(skillWindow(map, odd("liars"))?.anchorsBefore).toEqual([
    { id: "core.fractions-of-a-whole", taughtBy: [odd("odd"), fair("halves")] },
  ]);
});

test("a skill of the same module that teaches the same anchor skill is no other module's", () => {
  const graph = FAIR_SHARES.graph as SkillGraph & { skills: Record<string, object> };
  const twice = {
    ...FAIR_SHARES,
    graph: {
      ...FAIR_SHARES.graph,
      skills: {
        ...graph.skills,
        "equal-groups": { ...graph.skills["equal-groups"], teaches: ["core.fractions-of-a-whole"] },
        quarters: { ...graph.skills.quarters, prerequisites: ["core.fractions-of-a-whole"] },
      },
    } as unknown as SkillGraph,
  };
  const map = mosaic([twice, ODD_ONE_OUT], MAP, NOW);
  expect(skillWindow(map, fair("halves"))?.teaches).toEqual([
    { id: "core.fractions-of-a-whole", taughtBy: [] },
  ]);
  expect(skillWindow(map, fair("quarters"))?.anchorsBefore).toEqual([
    { id: "core.fractions-of-a-whole", taughtBy: [fair("equal-groups"), fair("halves")] },
  ]);
});

test("each state its practice: more once mastered, review when due, practise when not assessed", () => {
  const cases = [
    ["count-objects", "more"],
    ["equal-groups", "review"],
    ["explain-sharing", "practise"],
    ["draw-shares", "practise"],
    ["halves", "practise"],
    ["quarters", "locked"],
  ] as const;
  for (const [id, practice] of cases) {
    const cell = drawn.cells.get(fair(id));
    if (cell === undefined) throw new Error(id);
    expect([id, practiceOf(cell), skillWindow(drawn, fair(id))?.practice]).toEqual([
      id,
      practice,
      practice,
    ]);
  }
});

test("a skill not assessed has no path; one with no tasks has no practice", () => {
  expect(skillWindow(drawn, fair("draw-shares"))).toMatchObject({
    path: [],
    buildsOn: [],
    practice: "practise",
  });
  const noTasks = cognitiveMap([
    moduleSkills(
      MODULE,
      SKILL_MAP.skills.map((state) =>
        state.skill === "halves" ? { ...state, noTasks: true } : state,
      ),
    ),
    ODD_SKILLS,
  ]);
  const map = mosaic(MODULES, noTasks, NOW);
  expect(skillWindow(map, fair("halves"))?.practice).toBeNull();
});

test("a skill that is no cell has no window", () => {
  expect(skillWindow(drawn, "example/nowhere/skill/x")).toBeNull();
});

test("the window's place: over the other column, under or over the card in one, a sheet below 600", () => {
  const base: Placing = {
    view: { width: 1194, height: 834 },
    areas: { left: 20, top: 100, right: 1174, bottom: 900 },
    card: { left: 20, top: 120, right: 591, bottom: 360 },
    width: 372,
    height: 400,
    twoColumns: true,
    lastRow: false,
  };
  expect(placeWindow(base)).toEqual({ left: 802, top: 120 });
  const right = { ...base, card: { left: 603, top: 120, right: 1174, bottom: 360 } };
  expect(placeWindow(right)).toEqual({ left: 20, top: 120 });
  expect(
    placeWindow({ ...base, card: { ...base.card, top: 500, bottom: 780 }, lastRow: true }),
  ).toEqual({ left: 802, top: 380 });
  const one = { ...base, twoColumns: false, view: { width: 700, height: 834 } };
  expect(placeWindow({ ...one, card: { left: 20, top: 120, right: 680, bottom: 300 } })).toEqual({
    left: 308,
    top: 308,
  });
  expect(
    placeWindow({ ...one, card: { left: 20, top: 600, right: 680, bottom: 800 }, lastRow: true }),
  ).toEqual({ left: 308, top: 192 });
  // Kept inside the viewport, at its top where it is taller than the room.
  expect(placeWindow({ ...base, card: { ...base.card, top: -300 } })).toEqual({
    left: 802,
    top: 8,
  });
  expect(placeWindow({ ...base, height: 2000 })).toEqual({ left: 802, top: 8 });
  expect(placeWindow({ ...base, view: { width: 599, height: 834 } })).toBeNull();
});
