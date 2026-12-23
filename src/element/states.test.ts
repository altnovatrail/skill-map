import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  GRAPH,
  NO_TASKS,
  NONE_FITS,
  NOW,
  SKILL_MAP,
  skillMap,
  skillState,
} from "../core/fair-shares.fixture.js";
import { type SkillStatus, skillStates } from "../core/skill-states.js";
import { button, mount, mounted, settled, shadow, tile, useMap } from "./map.fixture.js";
import { wordsFor } from "./words.js";

useMap();

const { states, marks, noTasks } = wordsFor("en");

/** Count objects in progress, not mastered, with its tasks passed. */
const PASSED = skillMap([
  skillState({ skill: "count-objects", evidenceCount: 43, tasksPassed: true }),
]);

/** The English word of each value of ./states, as the element names a state or a mark. */
const WORD: Readonly<Record<SkillStatus, string>> = {
  "time-to-review": states.review,
  mastered: states.mastered,
  "in-progress": states.practising,
  "ready-to-start": states.ready,
  locked: states.locked,
  "needs-tutor": states["needs-tutor"],
  "no-tasks": states["no-tasks"],
  "not-assessed": marks.none,
};

describe("on the same data, the map and ./states give each skill one state", () => {
  const answers = {
    "the answer of the example": SKILL_MAP,
    "an answer that names no skill": skillMap([]),
    "a prerequisite in progress with its tasks passed": PASSED,
    "skills with no tasks for the learner": NO_TASKS,
    "every skill of verdict mastered": skillMap(
      ["count-objects", "halves", "equal-groups", "share-with-remainder", "quarters"].map((skill) =>
        skillState({ skill, masteryBand: "b1", evidenceCount: 3 }),
      ),
    ),
  };
  for (const [name, answer] of Object.entries(answers)) {
    test(name, async () => {
      await mount({ view: "learner" }, answer);
      const statuses = skillStates(GRAPH, answer, NOW);
      expect([...statuses.keys()]).toEqual(Object.keys(GRAPH.skills));
      for (const [id, status] of statuses) {
        const title = GRAPH.skills[id]?.title;
        expect(button(`${title}, ${WORD[status]}`)).toBeTruthy();
      }
    });
  }
});

test("a skill whose prerequisite has its tasks passed is ready to start, with Practise", async () => {
  await mount({ view: "learner" }, PASSED);
  expect(button(`Count objects, ${states.practising}`)).toBeTruthy();
  await userEvent.click(tile(`Halves, ${states.ready}`));
  expect(page.getByRole("button", { name: "Practise" }).query()).not.toBeNull();
  expect(shadow().textContent).not.toContain("Waits for");
});

describe("a skill with no tasks for the learner", () => {
  /** The card of the chosen skill. */
  const card = () => shadow().getElementById("details") as HTMLElement;
  /** The line under the legend, or null without one. */
  const note = () => shadow().querySelector(".legend-note");
  const why = () => card().querySelector(".waits.no-tasks");

  test("needs the tutor, under its title, and the skill after it is ready to start", async () => {
    await mount({ view: "learner" }, NO_TASKS);
    expect(button(`Halves, ${states["needs-tutor"]}`).querySelector(".word")?.textContent).toBe(
      "Needs the tutor",
    );
    expect(button(`Quarters, ${states.ready}`)).toBeTruthy();
    expect(button(`Equal groups, ${states.mastered}`)).toBeTruthy();
  });

  test("the legend has its pill with the count, and under the pills the line why", async () => {
    await mount({ view: "learner" }, NO_TASKS);
    const pills = [...shadow().querySelectorAll(".legend li")].map((item) => item.textContent);
    expect(pills).toContain("Needs the tutor 1");
    expect(note()?.textContent).toBe(noTasks["needs-tutor"]);
    expect(note()?.querySelector("svg.icon")).not.toBeNull();
    // The line stands right under the pills, and is hidden when no skill needs the tutor.
    expect(shadow().querySelector(".legend")?.nextElementSibling).toBe(note());
    expect((note() as HTMLElement).checkVisibility()).toBe(true);
    mounted().skillMap = SKILL_MAP;
    await settled();
    expect((note() as HTMLElement).checkVisibility()).toBe(false);
    expect(shadow().textContent).not.toContain(noTasks["needs-tutor"]);
  });

  test("the line under the legend going on new data moves nothing: the focus stays on Close", async () => {
    await mount({ view: "learner" }, NO_TASKS);
    await userEvent.click(tile(`Quarters, ${states.ready}`));
    const close = page.getByRole("button", { name: "Close" }).element() as HTMLElement;
    close.focus();
    mounted().skillMap = SKILL_MAP;
    await settled();
    expect(shadow().activeElement).toBe(close);
    expect(note()?.textContent).toBe("");
  });

  test("its card says it needs the tutor, and why in place of Practise", async () => {
    await mount({ view: "learner" }, NO_TASKS);
    await userEvent.click(tile(`Halves, ${states["needs-tutor"]}`));
    expect(card().querySelector(".card-status")?.textContent).toBe("Needs the tutor");
    expect(why()?.textContent).toBe("Its tasks need the tutor, not open for this profile yet");
    expect(page.getByRole("button", { name: "Practise" }).query()).toBeNull();
    expect(card().textContent).not.toContain("Waits for");
  });

  test("mastered, it keeps its state, and its card says why in place of Practise", async () => {
    await mount({ view: "learner" }, NO_TASKS);
    await userEvent.click(tile(`Equal groups, ${states.mastered}`));
    expect(card().querySelector(".card-status")?.textContent).toBe("Mastered");
    expect(why()?.textContent).toBe(noTasks["needs-tutor"]);
    expect(page.getByRole("button", { name: "Practise" }).query()).toBeNull();
    // The skill after it opens with Practise.
    await userEvent.click(tile(`Share with a remainder, ${states.ready}`));
    expect(page.getByRole("button", { name: "Practise" }).query()).not.toBeNull();
    expect(why()).toBeNull();
  });

  test("with none for the learner's age it says so, and never that the tutor is wanted", async () => {
    await mount({ view: "learner" }, NONE_FITS);
    const pills = [...shadow().querySelectorAll(".legend li")].map((item) => item.textContent);
    expect(pills).toContain("No tasks yet 1");
    const shown = () =>
      [...shadow().querySelectorAll<HTMLElement>(".legend-note")].filter((line) =>
        line.checkVisibility(),
      );
    expect(shown().map((line) => line.textContent)).toEqual(["No tasks here for this age yet"]);
    await userEvent.click(tile("Halves, No tasks yet"));
    expect(card().querySelector(".card-status")?.textContent).toBe("No tasks yet");
    expect(why()?.textContent).toBe("No tasks here for this age yet");
    expect(shadow().textContent).not.toContain("tutor");
    // With a skill of each reason, a line for each.
    mounted().skillMap = {
      ...NONE_FITS,
      skills: NONE_FITS.skills.map((state) =>
        state.skill === "quarters" ? { ...state, noTasks: true, noTasksReason: 1 } : state,
      ),
    };
    await settled();
    expect(shown().map((line) => line.textContent)).toEqual([
      noTasks["needs-tutor"],
      noTasks["no-tasks"],
    ]);
  });

  test("on the adult's view its card says why too", async () => {
    await mount({ view: "adult" }, NO_TASKS);
    await userEvent.click(tile(`Halves, ${states["needs-tutor"]}`));
    expect(why()?.textContent).toBe(noTasks["needs-tutor"]);
  });

  test("in Russian, by spec's shared words", async () => {
    await mount({ view: "learner", lang: "ru" }, NO_TASKS);
    const ru = wordsFor("ru");
    expect(ru.states["needs-tutor"]).toBe("Нужен наставник");
    expect(ru.noTasks["needs-tutor"]).toBe(
      "Задачи этого навыка читает наставник — для этого профиля он пока недоступен",
    );
    expect(ru.states["no-tasks"]).toBe("Пока без задач");
    expect(ru.noTasks["no-tasks"]).toBe("Для этого возраста здесь пока нет задач");
    await userEvent.click(tile("Halves, Нужен наставник"));
    expect(note()?.textContent).toBe(ru.noTasks["needs-tutor"]);
    expect(why()?.textContent).toBe(ru.noTasks["needs-tutor"]);
  });
});
