import type { SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { expect, test } from "vitest";
import { MODULE, SKILL_MAP } from "./fair-shares.fixture.js";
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
} from "./mosaic.fixture.js";
import { mosaic } from "./mosaic.js";
import { goalTakes, type Placing, placeWindow, practiceOf, skillWindow } from "./skill-window.js";

const fair = (id: string) => `${MODULE}/skill/${id}`;
const odd = (id: string) => `${ODD}/skill/${id}`;
const drawn = mosaic(MODULES, MAP, GOAL, NOW);

test("a locked skill of the goal: its path, what it builds on, and the star to remove it", () => {
  const window = skillWindow(drawn, fair("quarters"), GOAL.length, "open");
  expect(window).toMatchObject({
    areaGoal: null,
    teaches: [],
    path: [fair("halves")],
    buildsOn: [fair("explain-sharing"), fair("halves")],
    anchorsBefore: [],
    opens: [],
    practice: "locked",
    goal: { action: "remove", primary: false },
  });
  expect(window?.cell.skill).toBe(fair("quarters"));
});

test("a skill ready to start: its anchor prerequisite, and the star by the goal's size", () => {
  const ready = fair("share-with-remainder");
  expect(skillWindow(drawn, ready, 2, "open")).toMatchObject({
    path: [],
    buildsOn: [fair("equal-groups")],
    anchorsBefore: [{ id: "core.multiplication-table", taughtBy: [] }],
    practice: "practise",
    goal: { action: "add", primary: false },
  });
  expect(skillWindow(drawn, ready, 3, "open")?.goal).toEqual({ action: "change", primary: false });
  expect(skillWindow(drawn, ready, 3, "pin")?.goal).toEqual({ action: "change", primary: false });
  expect(skillWindow(drawn, ready, 0, null)?.goal).toBeNull();
});

test("a locked skill not in the goal makes the star the first action", () => {
  const goal = [GOAL[0] as (typeof GOAL)[number]];
  const map = mosaic(MODULES, MAP, goal, NOW);
  expect(skillWindow(map, fair("quarters"), 1, "open")?.goal).toEqual({
    action: "add",
    primary: true,
  });
});

test("an area of the goal, and what a skill opens in its module", () => {
  expect(skillWindow(drawn, odd("if-then"), 2, "open")).toMatchObject({
    areaGoal: 1,
    teaches: [{ id: "core.logical-reasoning", taughtBy: [] }],
    path: [],
    buildsOn: [odd("groups"), odd("odd")],
    opens: [odd("liars")],
    practice: "practise",
    goal: { action: "add" },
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
  const map = mosaic([FAIR_SHARES, linked], MAP, GOAL, NOW);
  expect(skillWindow(map, fair("halves"), 2, "open")).toMatchObject({
    teaches: [{ id: "core.fractions-of-a-whole", taughtBy: [odd("odd")] }],
    opens: [fair("quarters"), odd("liars")],
  });
  expect(skillWindow(map, odd("liars"), 2, "open")?.anchorsBefore).toEqual([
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
  const map = mosaic([twice, ODD_ONE_OUT], MAP, GOAL, NOW);
  expect(skillWindow(map, fair("halves"), 2, "open")?.teaches).toEqual([
    { id: "core.fractions-of-a-whole", taughtBy: [] },
  ]);
  expect(skillWindow(map, fair("quarters"), 2, "open")?.anchorsBefore).toEqual([
    { id: "core.fractions-of-a-whole", taughtBy: [fair("equal-groups"), fair("halves")] },
  ]);
});

test("each state its practice; the goal takes no skill mastered, by criteria or not assessed", () => {
  const cases = [
    ["count-objects", "more", false],
    ["equal-groups", "review", false],
    ["explain-sharing", "write", false],
    ["draw-shares", "practise", false],
    ["halves", "practise", true],
    ["quarters", "locked", true],
  ] as const;
  for (const [id, practice, takes] of cases) {
    const cell = drawn.cells.get(fair(id));
    if (cell === undefined) throw new Error(id);
    expect([id, practiceOf(cell), goalTakes(cell)]).toEqual([id, practice, takes]);
    if (!takes) expect(skillWindow(drawn, fair(id), 0, "open")?.goal).toBeNull();
  }
});

test("a skill not assessed has no path; one with no tasks has no practice and no star", () => {
  expect(skillWindow(drawn, fair("draw-shares"), 2, "open")).toMatchObject({
    path: [],
    buildsOn: [],
    practice: "practise",
    goal: null,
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
  const map = mosaic(MODULES, noTasks, GOAL, NOW);
  expect(skillWindow(map, fair("halves"), 2, "open")).toMatchObject({
    practice: null,
    goal: null,
  });
});

test("an item of the goal is always taken out: mastered, by criteria, not assessed or with no tasks", () => {
  const ids = ["count-objects", "equal-groups", "explain-sharing", "draw-shares", "halves"];
  const goal = ids.map((id) => goalItem("skill", fair(id)));
  const noTasks = cognitiveMap([
    moduleSkills(
      MODULE,
      SKILL_MAP.skills.map((state) =>
        state.skill === "halves" ? { ...state, noTasks: true } : state,
      ),
    ),
    ODD_SKILLS,
  ]);
  const map = mosaic(MODULES, noTasks, goal, NOW);
  for (const id of ids) {
    for (const edit of ["open", "pin"] as const) {
      expect([id, skillWindow(map, fair(id), goal.length, edit)?.goal]).toEqual([
        id,
        { action: "remove", primary: false },
      ]);
    }
    expect(skillWindow(map, fair(id), goal.length, null)?.goal).toBeNull();
  }
});

test("a skill that is no cell has no window", () => {
  expect(skillWindow(drawn, "example/nowhere/skill/x", 0, "open")).toBeNull();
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
