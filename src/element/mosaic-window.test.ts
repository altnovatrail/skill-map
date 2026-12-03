import type { SkillGraph } from "@altnovatrail/spec/formatv0/open";
import axe from "axe-core";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { MODULE, SKILL_MAP } from "../core/fair-shares.fixture.js";
import {
  cognitiveMap,
  FAIR_SHARES,
  GOAL,
  goalItem,
  MAP,
  moduleSkills,
  ODD_ONE_OUT,
  ODD_SKILLS,
} from "../core/mosaic.fixture.js";
import type { SkillChooseEvent } from "./index.js";
import { cell, mountedMosaic, mountMosaic, root, settled, useMosaic } from "./mosaic.fixture.js";
import type { SkillGoalEvent, SkillSelectEvent } from "./mosaic.js";

// A skill's window in the mosaic of the synthetic cognitive map: what it shows of each kind of
// skill, its actions as events, the keyboard and the focus, its place beside the areas or as a
// sheet, its words in each language, and axe-core on it.

useMosaic();

const fair = (id: string) => `${MODULE}/skill/${id}`;
const odd = (id: string) => `example/odd-one-out/skill/${id}`;

/** The window. */
const dialog = () => root().querySelector("dialog.pop") as HTMLDialogElement;
/** The window's text as it is laid out, part by part. */
function parts(): string[] {
  return [...dialog().querySelectorAll<HTMLElement>(".pop-head, .tags, .note, .sub, .acts")].map(
    (node) =>
      // biome-ignore lint/performance/useDomNodeTextContent: the text as laid out keeps its parts apart.
      node.innerText
        .replace(/\s+/g, " ")
        .replace(/\s*,\s*/g, ", ")
        .trim(),
  );
}
/** A button of the window by its name. */
function button(name: string): HTMLButtonElement {
  const found = [...dialog().querySelectorAll("button")].find((node) =>
    (node.getAttribute("aria-label") ?? node.textContent ?? "").startsWith(name),
  );
  if (found === undefined) throw new Error(`no button is named «${name}…» in the window`);
  return found;
}
const focused = () => root().activeElement;

/** Taps a cell and lets the element follow. */
async function open(name: string): Promise<void> {
  await userEvent.click(cell(name));
  await settled();
}

afterEach(async () => {
  await page.viewport(414, 896);
});

describe("what the window shows", () => {
  test("a tap on a cell opens its skill's window: where, its state and goal, its path, its practice", async () => {
    await page.viewport(1194, 834);
    const mosaic = await mountMosaic();
    const sent: (string | null)[] = [];
    mosaic.addEventListener("skillselect", (event: SkillSelectEvent) => {
      sent.push(event.detail.skill);
    });
    await open("Quarters");
    expect(dialog().matches(":modal")).toBe(true);
    expect(sent).toEqual([fair("quarters")]);
    expect(cell("Quarters").getAttribute("aria-expanded")).toBe("true");
    expect(cell("Quarters").getAttribute("aria-haspopup")).toBe("dialog");
    expect(cell("Halves").getAttribute("aria-expanded")).toBe("false");
    const title = root().getElementById(dialog().getAttribute("aria-labelledby") ?? "");
    expect(title?.textContent).toBe("Quarters");
    expect(title?.tagName).toBe("H3");
    expect(parts()).toEqual([
      "Numbers and counting · Fair shares Quarters",
      "Locked Goal 2",
      "First master — 1 skill 1 Halves, In progress",
      "Opens The top of its area",
      "Locked for now",
    ]);
    expect(button("Locked for now").disabled).toBe(true);
    expect(dialog().querySelectorAll("[data-act=goal]")).toHaveLength(0);
    expect(focused()).toBe(dialog().querySelector(".pop-body"));
  });

  test("a skill ready to start: what it builds on, an anchor skill no module teaches among them", async () => {
    await mountMosaic();
    await open("Share with a remainder");
    expect(parts()).toEqual([
      "Numbers and counting · Fair shares Share with a remainder",
      "Ready to start",
      "Builds on Equal groups, Time to review Multiplication table, an anchor skill no module here teaches",
      "Opens The top of its area",
      "Practise",
    ]);
  });

  test("an area of the goal says so; a place to start says so", async () => {
    await mountMosaic();
    await open("Лишний");
    expect(parts()).toEqual([
      "Logic and reasoning · Лишний Лишний",
      "Mastered",
      "Part of goal 1: the area “Logic and reasoning”.",
      "Builds on Nothing — a place to start",
      "Opens Если — то, In progress",
      "Practise more",
    ]);
  });

  test("a skill not assessed says so, with no path and no star", async () => {
    await mountMosaic({ "goal-edit": "open" });
    await open("Draw shares");
    expect(parts()).toEqual([
      "Creativity · Fair shares Draw shares",
      "Not assessed",
      "Not assessed: its tasks give no verdict, so nothing counts it mastered.",
      "Builds on Nothing — a place to start",
      "Opens The top of its area",
      "Practise",
    ]);
  });

  test("a skill with no tasks for the profile: the hourglass and why, and no practice or star", async () => {
    const noTasks = cognitiveMap([
      moduleSkills(
        MODULE,
        SKILL_MAP.skills.map((state) =>
          state.skill === "halves" ? { ...state, noTasks: true } : state,
        ),
      ),
      ODD_SKILLS,
    ]);
    await mountMosaic({ "goal-edit": "open" }, { cognitiveMap: noTasks });
    await open("Halves");
    expect(parts().at(-1)).toBe("Its tasks need the tutor, not open for this profile yet");
    expect(dialog().querySelector(".why svg")).not.toBeNull();
    expect(dialog().querySelectorAll(".acts button")).toHaveLength(0);
  });

  test("an anchor skill: the note, and the skills of the other modules that teach it, with their states", async () => {
    const graph = ODD_ONE_OUT.graph as SkillGraph & { skills: Record<string, object> };
    const linked = {
      ...ODD_ONE_OUT,
      graph: {
        skills: {
          ...graph.skills,
          odd: { ...graph.skills.odd, teaches: ["core.fractions-of-a-whole"] },
        },
      } as unknown as SkillGraph,
    };
    const mosaic = await mountMosaic({}, { modules: [FAIR_SHARES, linked] });
    await open("Halves");
    expect(parts().slice(2, 4)).toEqual([
      "An anchor skill: several subjects teach it. Mastered in one, it counts in all.",
      "Taught in other modules too Лишний · Лишний, Mastered",
    ]);
    const other = dialog().querySelector(".sub .link") as HTMLButtonElement;
    expect(other.querySelector(".from span")?.getAttribute("lang")).toBe("ru");
    other.click();
    await settled();
    expect(mosaic.selected).toBe(odd("odd"));
    expect(parts()[0]).toBe("Logic and reasoning · Лишний Лишний");
    expect(parts()[2]).toBe(
      "An anchor skill: several subjects teach it. Mastered in one, it counts in all.",
    );
  });

  test("in Russian the window's words are Russian, the titles in their modules' languages", async () => {
    await mountMosaic({ lang: "ru", "goal-edit": "open" });
    await open("Quarters");
    expect(dialog().querySelector(".pop-body")?.getAttribute("lang")).toBe("ru");
    expect(parts()).toEqual([
      "Числа и счёт · Fair shares Quarters",
      "Ещё закрыт Цель 2",
      "Сначала освоить — 1 навык 1 Halves, В работе",
      "Открывает Вершина своей области",
      "Пока закрыт Убрать из цели",
    ]);
    expect(dialog().querySelector(".pop-title")?.getAttribute("lang")).toBe("en");
    expect(button("Закрыть").getAttribute("aria-label")).toBe("Закрыть");
  });
});

describe("the window's actions", () => {
  test("a step and a link open their skills' windows in place, the focus at the top", async () => {
    const mosaic = await mountMosaic();
    await open("Quarters");
    button("1Halves").focus();
    await userEvent.keyboard("{Enter}");
    await settled();
    expect(mosaic.selected).toBe(fair("halves"));
    expect(dialog().querySelector(".pop-title")?.textContent).toBe("Halves");
    expect(focused()).toBe(dialog().querySelector(".pop-body"));
    expect(cell("Halves").getAttribute("aria-expanded")).toBe("true");
    expect(cell("Quarters").getAttribute("aria-expanded")).toBe("false");
    button("Quarters").click();
    await settled();
    expect(mosaic.selected).toBe(fair("quarters"));
  });

  test("the practice tells skillchoose with the skill, and the window stays", async () => {
    const mosaic = await mountMosaic();
    const chosen: string[] = [];
    mosaic.addEventListener("skillchoose", (event: SkillChooseEvent) => {
      chosen.push(event.detail.skill);
      expect(Object.isFrozen(event.detail)).toBe(true);
      expect(event.bubbles && event.composed).toBe(true);
    });
    for (const [name, words] of [
      ["Halves", "Practise"],
      ["Equal groups", "Review"],
      ["Explain how you shared", "Write"],
      ["Count objects", "Practise more"],
    ] as const) {
      mountedMosaic().selected = null;
      await settled();
      await open(name);
      await userEvent.click(button(words));
      await settled();
      expect(dialog().open).toBe(true);
    }
    expect(chosen).toEqual([
      fair("halves"),
      fair("equal-groups"),
      fair("explain-sharing"),
      fair("count-objects"),
    ]);
  });

  test("the star by what the goal takes: remove, add, or change a full goal; skillgoal tells it", async () => {
    const mosaic = await mountMosaic({ "goal-edit": "open" });
    const asked: [string, string][] = [];
    mosaic.addEventListener("skillgoal", (event: SkillGoalEvent) => {
      asked.push([event.detail.skill, event.detail.action]);
      expect(Object.isFrozen(event.detail)).toBe(true);
      expect(event.bubbles && event.composed).toBe(true);
    });
    await open("Quarters");
    expect(button("Remove from the goal").getAttribute("aria-haspopup")).toBeNull();
    await userEvent.click(button("Remove from the goal"));
    mosaic.selected = fair("share-with-remainder");
    await settled();
    const add = button("Make it the goal");
    expect(add.classList.contains("prim")).toBe(false);
    expect(add.querySelector("svg")).not.toBeNull();
    await userEvent.click(add);
    mosaic.goal = [...GOAL, goalItem("area", "language")];
    await settled();
    expect(button("The goal is full — change").getAttribute("aria-haspopup")).toBe("dialog");
    await userEvent.click(button("The goal is full — change"));
    expect(asked).toEqual([
      [fair("quarters"), "remove"],
      [fair("share-with-remainder"), "add"],
      [fair("share-with-remainder"), "change"],
    ]);
    // A skill mastered, by criteria or not assessed, not in the goal, is no goal's to add.
    for (const skill of [fair("count-objects"), fair("explain-sharing"), fair("draw-shares")]) {
      mosaic.selected = skill;
      await settled();
      expect(dialog().querySelectorAll("[data-act=goal]")).toHaveLength(0);
    }
  });

  test("an item of the goal is taken out whatever it is: mastered, with no tasks, by criteria, not assessed", async () => {
    const noTasks = cognitiveMap([
      moduleSkills(
        MODULE,
        SKILL_MAP.skills.map((state) =>
          state.skill === "halves" ? { ...state, noTasks: true } : state,
        ),
      ),
      ODD_SKILLS,
    ]);
    const items = [
      ["Count objects", "count-objects"],
      ["Halves", "halves"],
      ["Explain how you shared", "explain-sharing"],
    ] as const;
    const mosaic = await mountMosaic(
      { "goal-edit": "open" },
      { cognitiveMap: noTasks, goal: items.map(([, id]) => goalItem("skill", fair(id))) },
    );
    const asked: [string, string][] = [];
    mosaic.addEventListener("skillgoal", (event: SkillGoalEvent) => {
      asked.push([event.detail.skill, event.detail.action]);
    });
    for (const [name] of items) {
      mosaic.selected = null;
      await settled();
      await open(name);
      await userEvent.click(button("Remove from the goal"));
    }
    // Not assessed, behind the PIN: the lock, and the same request.
    mosaic.setAttribute("goal-edit", "pin");
    mosaic.goal = [goalItem("skill", fair("draw-shares"))];
    mosaic.selected = fair("draw-shares");
    await settled();
    const pinned = button("Remove from the goal, behind the PIN");
    expect(pinned.querySelector(".lock")).not.toBeNull();
    await userEvent.click(pinned);
    expect(asked).toEqual([
      [fair("count-objects"), "remove"],
      [fair("halves"), "remove"],
      [fair("explain-sharing"), "remove"],
      [fair("draw-shares"), "remove"],
    ]);
    mosaic.removeAttribute("goal-edit");
    await settled();
    expect(dialog().querySelectorAll("[data-act=goal]")).toHaveLength(0);
  });

  test("a locked skill makes the star the first action; behind the PIN the star has a lock", async () => {
    const mosaic = await mountMosaic(
      { "goal-edit": "pin" },
      { goal: [goalItem("area", "logic")], selected: fair("quarters") },
    );
    const star = button("Make it the goal, behind the PIN");
    expect(star.classList.contains("prim")).toBe(true);
    expect(star.textContent).toBe("Make it the goal");
    expect(star.querySelector(".lock")).not.toBeNull();
    expect(star.getAttribute("aria-haspopup")).toBe("dialog");
    mosaic.removeAttribute("goal-edit");
    await settled();
    expect(dialog().querySelectorAll("[data-act=goal]")).toHaveLength(0);
  });
});

describe("closing, the keyboard and the focus", () => {
  test("Escape, Close and a tap outside close it, the focus back on the cell", async () => {
    const mosaic = await mountMosaic();
    const sent: (string | null)[] = [];
    mosaic.addEventListener("skillselect", (event: SkillSelectEvent) => {
      sent.push(event.detail.skill);
    });
    await open("Quarters");
    await userEvent.keyboard("{Escape}");
    await settled();
    expect(dialog().open).toBe(false);
    expect(focused()).toBe(cell("Quarters"));
    expect(cell("Quarters").getAttribute("aria-expanded")).toBe("false");

    await open("Halves");
    await userEvent.click(button("Close"));
    await settled();
    expect(dialog().open).toBe(false);
    expect(focused()).toBe(cell("Halves"));

    await open("Halves");
    const box = dialog().getBoundingClientRect();
    expect(box.top).toBeGreaterThan(20);
    await userEvent.click(dialog(), { force: true, position: { x: 10, y: -10 } });
    await settled();
    expect(dialog().open).toBe(false);
    expect(mosaic.selected).toBeNull();
    expect(sent).toEqual([fair("quarters"), null, fair("halves"), null, fair("halves"), null]);
  });

  test("Tab goes through the window and stays out of the cells while it is open", async () => {
    await mountMosaic({ "goal-edit": "open" });
    await open("Quarters");
    const order: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      await userEvent.tab();
      const active = focused() as HTMLElement | null;
      order.push(active?.getAttribute("aria-label") ?? (active?.textContent ?? "").trim());
    }
    // "Locked for now" does nothing, and takes no focus.
    expect(order).toEqual(["Close", "1Halves, In progress", "Remove from the goal"]);
    // Past the last, the focus leaves the page or comes back to the window, never to a cell.
    for (let i = 0; i < 3; i += 1) {
      await userEvent.tab();
      const active = focused();
      expect(active === null || dialog().contains(active)).toBe(true);
    }
  });

  test("Close names itself by a tooltip, white on #1d1d1f, shown on the keyboard's focus", async () => {
    await mountMosaic();
    await open("Quarters");
    await userEvent.tab();
    const close = button("Close");
    expect(focused()).toBe(close);
    const tip = getComputedStyle(close, "::after");
    expect(tip.content).toBe('"Close"');
    expect(tip.visibility).toBe("visible");
    expect(tip.backgroundColor).toBe("rgb(29, 29, 31)");
    expect(tip.color).toBe("rgb(255, 255, 255)");
  });

  test("app opens a window by selected, which sends no event, and closes it by null", async () => {
    const mosaic = await mountMosaic({}, { selected: fair("halves") });
    let sent = 0;
    mosaic.addEventListener("skillselect", () => {
      sent += 1;
    });
    expect(dialog().matches(":modal")).toBe(true);
    expect(dialog().querySelector(".pop-title")?.textContent).toBe("Halves");
    mosaic.selected = null;
    await settled();
    expect(dialog().open).toBe(false);
    mosaic.selected = "example/nowhere/skill/x";
    await settled();
    expect(dialog().open).toBe(false);
    expect(sent).toBe(0);
  });

  test("new data redraw an open window in place: the focus stays on its button", async () => {
    const mosaic = await mountMosaic({ "goal-edit": "open" });
    await open("Quarters");
    button("Remove from the goal").focus();
    mosaic.goal = [GOAL[0] as (typeof GOAL)[number]];
    await settled();
    expect((focused() as HTMLElement).textContent).toBe("Make it the goal");
  });

  test("a focused button that goes with new data leaves the focus at the window's top", async () => {
    const mosaic = await mountMosaic({ "goal-edit": "open" });
    await open("Quarters");
    button("Remove from the goal").focus();
    mosaic.removeAttribute("goal-edit");
    await settled();
    expect(focused()).toBe(dialog().querySelector(".pop-body"));
  });

  test("a skill selected while the mosaic is hidden opens its window once it is shown", async () => {
    const frame = document.createElement("div");
    frame.hidden = true;
    document.body.append(frame);
    try {
      const mosaic = await mountMosaic({}, { selected: fair("halves") }, frame);
      expect(dialog().open).toBe(false);
      frame.hidden = false;
      mosaic.goal = [...mosaic.goal];
      await settled();
      expect(dialog().matches(":modal")).toBe(true);
    } finally {
      mountedMosaic().remove();
      frame.remove();
    }
  });

  test("a window open as the element leaves the page opens again when it comes back", async () => {
    const mosaic = await mountMosaic({}, { selected: fair("halves") });
    const parent = mosaic.parentElement as HTMLElement;
    mosaic.remove();
    await settled();
    parent.append(mosaic);
    await settled();
    expect(dialog().matches(":modal")).toBe(true);
  });
});

describe("where the window stands", () => {
  test("on a wide screen it covers the other column, at its outer edge, its top at the card's", async () => {
    await page.viewport(1194, 834);
    const frame = document.createElement("div");
    frame.style.padding = "24px";
    document.body.append(frame);
    await mountMosaic({}, {}, frame);
    await open("Лишний");
    const areas = root().querySelector(".areas")?.getBoundingClientRect() as DOMRect;
    const card = root().querySelectorAll("section.area")[0]?.getBoundingClientRect() as DOMRect;
    const box = dialog().getBoundingClientRect();
    expect(Math.round(box.right)).toBe(Math.round(areas.right));
    expect(Math.round(box.top)).toBe(Math.round(card.top));
    expect(Math.round(box.width)).toBe(372);
    // The second column's card: the window over the first column, at its left edge.
    mountedMosaic().selected = fair("count-objects");
    await settled();
    expect(Math.round(dialog().getBoundingClientRect().left)).toBe(Math.round(areas.left));
    expect(getComputedStyle(dialog(), "::backdrop").backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });

  test("in one column it hangs under its card, at the card's right edge", async () => {
    await page.viewport(700, 834);
    const frame = document.createElement("div");
    frame.style.width = "600px";
    document.body.append(frame);
    try {
      await mountMosaic({}, {}, frame);
      await open("Лишний");
      const card = root().querySelectorAll("section.area")[0]?.getBoundingClientRect() as DOMRect;
      const box = dialog().getBoundingClientRect();
      expect(Math.round(box.right)).toBe(Math.round(card.right));
      expect(Math.round(box.top)).toBe(Math.round(card.bottom + 8));
    } finally {
      mountedMosaic().remove();
      frame.remove();
    }
  });

  test("below 600 CSS px it is a sheet from the bottom, the whole width, over the dimmed page", async () => {
    await page.viewport(599, 800);
    await mountMosaic();
    await open("Quarters");
    const box = dialog().getBoundingClientRect();
    expect(Math.round(box.left)).toBe(0);
    expect(Math.round(box.right)).toBe(document.documentElement.clientWidth);
    expect(Math.round(box.bottom)).toBe(document.documentElement.clientHeight);
    expect(getComputedStyle(dialog()).borderTopLeftRadius).toBe("28px");
    expect(getComputedStyle(dialog(), "::backdrop").backgroundColor).toBe("rgba(0, 0, 0, 0.22)");
  });
});

describe("the window's accessibility", () => {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  for (const [name, attributes, skill] of [
    ["a locked skill of the goal", { "goal-edit": "open" }, fair("quarters")],
    [
      "in Russian, behind the PIN",
      { lang: "ru", "goal-edit": "pin" },
      fair("share-with-remainder"),
    ],
    ["an area of the goal", {}, odd("if-then")],
  ] as const) {
    test(`axe finds no violation of WCAG 2.2 AA in the window: ${name}`, async () => {
      await page.viewport(1194, 834);
      await mountMosaic(attributes, { selected: skill, cognitiveMap: MAP });
      const results = await axe.run(dialog(), { runOnly: { type: "tag", values: TAGS } });
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.html).join(" | ")}`),
      ).toEqual([]);
    });
  }
});
