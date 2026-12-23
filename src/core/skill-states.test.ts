import type { GetSkillMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type { SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { expect, test } from "vitest";
import { GRAPH, NOW, SKILL_MAP, skillMap, skillState } from "./fair-shares.fixture.js";
import { skillStates } from "./skill-states.js";

test("example/fair-shares: each skill's state or mark, as in docs/architecture.md", () => {
  expect([...skillStates(GRAPH, SKILL_MAP, NOW)]).toEqual([
    ["count-objects", "mastered"],
    ["draw-shares", "not-assessed"],
    ["halves", "in-progress"],
    ["equal-groups", "time-to-review"],
    ["explain-sharing", "not-assessed"],
    ["share-with-remainder", "ready-to-start"],
    ["quarters", "locked"],
  ]);
});

test("the module's level and when an adult set it change no state or mark of the rule", () => {
  const set: GetSkillMapResponse = {
    ...SKILL_MAP,
    levelBand: "b2",
    levelSetAt: { $typeName: "google.protobuf.Timestamp", seconds: 1_800_000_000n, nanos: 0 },
  };
  expect([...skillStates(GRAPH, set, NOW)]).toEqual([...skillStates(GRAPH, SKILL_MAP, NOW)]);
});

test("null past the types gives the marks alone: no skill of verdict, and no undefined", () => {
  const statuses = skillStates(GRAPH, null as unknown as GetSkillMapResponse, NOW);
  expect([...statuses]).toEqual([
    ["draw-shares", "not-assessed"],
    ["explain-sharing", "not-assessed"],
  ]);
});

test("an answer that names no skill still gives each skill its state, and the anchor skills none", () => {
  const graph: SkillGraph = {
    skills: {
      base: { title: "Base", assessability: "verdict", prerequisites: ["core.counting"] },
      next: { title: "Next", assessability: "verdict", prerequisites: ["base"] },
    },
  };
  expect([...skillStates(graph, skillMap([]), NOW)]).toEqual([
    ["base", "ready-to-start"],
    ["next", "locked"],
  ]);
});

test("a skill with no tasks for the learner needs the tutor, or stays mastered, and opens the next", () => {
  const graph: SkillGraph = {
    skills: {
      "posts-and-gaps": { title: "Posts and gaps", assessability: "verdict" },
      "taking-turns": {
        title: "Taking turns",
        assessability: "verdict",
        prerequisites: ["posts-and-gaps"],
      },
    },
  };
  const statuses = (fields: Partial<Parameters<typeof skillState>[0]>) => [
    ...skillStates(graph, skillMap([skillState({ skill: "posts-and-gaps", ...fields })]), NOW),
  ];
  expect(statuses({ noTasks: true, noTasksReason: 1 })).toEqual([
    ["posts-and-gaps", "needs-tutor"],
    ["taking-turns", "ready-to-start"],
  ]);
  expect(statuses({ noTasks: true, noTasksReason: 2 })).toEqual([
    ["posts-and-gaps", "no-tasks"],
    ["taking-turns", "ready-to-start"],
  ]);
  expect(statuses({ noTasks: true, evidenceCount: 3, masteryBand: "b1" })).toEqual([
    ["posts-and-gaps", "mastered"],
    ["taking-turns", "ready-to-start"],
  ]);
  expect(statuses({})).toEqual([
    ["posts-and-gaps", "ready-to-start"],
    ["taking-turns", "locked"],
  ]);
});

test("a prerequisite in progress with its tasks passed makes the next skill ready to start", () => {
  const graph: SkillGraph = {
    skills: {
      "count-objects": { title: "Count objects", assessability: "verdict" },
      "posts-and-gaps": {
        title: "Posts and gaps",
        assessability: "verdict",
        prerequisites: ["count-objects"],
      },
    },
  };
  const counted = { skill: "count-objects", evidenceCount: 43 };
  const statuses = (tasksPassed: boolean) => [
    ...skillStates(graph, skillMap([skillState({ ...counted, tasksPassed })]), NOW),
  ];
  expect(statuses(true)).toEqual([
    ["count-objects", "in-progress"],
    ["posts-and-gaps", "ready-to-start"],
  ]);
  expect(statuses(false)).toEqual([
    ["count-objects", "in-progress"],
    ["posts-and-gaps", "locked"],
  ]);
});
