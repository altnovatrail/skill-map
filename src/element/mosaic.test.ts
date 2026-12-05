import axe from "axe-core";
import { describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { cognitiveMap, MAP, MODULES, moduleSkills, ODD_ONE_OUT } from "../core/mosaic.fixture.js";
import type { MosaicModule } from "../core/mosaic.js";
import {
  cell,
  mountedMosaic,
  mountMosaic,
  names,
  root,
  settled,
  useMosaic,
} from "./mosaic.fixture.js";
import { NovatrailSkillMosaic, type SkillSelectEvent } from "./mosaic.js";
import { line } from "./mosaic-styles.js";

// The mosaic of areas on the synthetic cognitive map of two modules: what it draws, its words in
// each language, its look as the mockup's, its choice of a cell, and axe-core on it.

useMosaic();

const QUARTERS = "example/fair-shares/skill/quarters";
const LIARS = "example/odd-one-out/skill/liars";

describe("what the mosaic draws", () => {
  test("each area its heading, gain, count and cells, in the closed list's order", async () => {
    await mountMosaic();
    expect(names()).toEqual([
      [
        "Logic and reasoning",
        ["Группы, Time to review", "Лишний, Mastered", "Если — то, In progress, an anchor skill"],
      ],
      [
        "Numbers and counting",
        [
          "Count objects, Mastered",
          "Equal groups, Time to review",
          "Halves, In progress, an anchor skill",
          "Quarters, Locked",
          "Share with a remainder, Ready to start",
          "Правда и ложь, Locked",
        ],
      ],
      ["Language and speech", ["Explain how you shared, Feedback by criteria, an anchor skill"]],
      ["Creativity", ["Draw shares, Not assessed"]],
    ]);
    const heads = [...root().querySelectorAll(".head")].map((head) => [
      head.querySelector(".ini")?.textContent,
      (head.querySelector(".gain") as HTMLElement).getBoundingClientRect().width === 0
        ? null
        : head.querySelector(".gain")?.textContent,
      head.querySelector(".count")?.textContent,
    ]);
    expect(heads).toEqual([
      ["Lo", "+2 this month", "2 of 3 mastered"],
      ["N", "+1 this month", "2 of 6 mastered"],
      ["La", null, "0 of 0 mastered · 1 by criteria"],
      ["C", null, "0 of 0 mastered"],
    ]);
    for (const initial of root().querySelectorAll(".ini")) {
      expect(initial.getAttribute("aria-hidden")).toBe("true");
    }
  });

  test("the mosaic knows no goal: no property, no attribute, no star, no ring with no cell selected", async () => {
    const mosaic = await mountMosaic({ "goal-edit": "open" });
    expect("goal" in mosaic).toBe(false);
    expect(NovatrailSkillMosaic.observedAttributes).not.toContain("goal-edit");
    expect(root().querySelectorAll(".ini.goal, .star, .ring, section.goal")).toHaveLength(0);
    expect(
      names()
        .flatMap(([, cells]) => cells)
        .filter((name) => /goal/i.test(name)),
    ).toEqual([]);
  });

  test("a gap before each next tier and a diamond on an anchor's skill", async () => {
    await mountMosaic();
    const numbers = [...(root().querySelectorAll("section.area")[1]?.querySelectorAll("li") ?? [])];
    expect(numbers.map((item) => item.classList.contains("next"))).toEqual([
      false,
      true,
      false,
      true,
      false,
      false,
    ]);
    expect(cell("Halves").querySelector(".diamond")).not.toBeNull();
    expect(cell("Count objects").querySelector(".diamond")).toBeNull();
  });

  test("the bar has a part for each state, as long as its share of the area", async () => {
    await mountMosaic();
    const bar = root().querySelector(".bar") as HTMLElement;
    expect(
      [...bar.children].map((part) => [
        (part as HTMLElement).dataset.state,
        (part as HTMLElement).style.flexGrow,
      ]),
    ).toEqual([
      ["mastered", "1"],
      ["review", "1"],
      ["practising", "1"],
    ]);
    expect(bar.getAttribute("aria-hidden")).toBe("true");
  });

  test("a title in its module's language, the words in the element's", async () => {
    await mountMosaic();
    expect(root().querySelector(".mosaic")?.getAttribute("lang")).toBe("en");
    expect(cell("Лишний").querySelector(".label > span")?.getAttribute("lang")).toBe("ru");
    expect(cell("Count objects").querySelector(".label > span")?.hasAttribute("lang")).toBe(false);
  });

  test("in Russian the words are Russian, and a title not", async () => {
    await mountMosaic({ lang: "ru-RU" });
    expect(names()[0]).toEqual([
      "Логика и рассуждение",
      ["Группы, Пора повторить", "Лишний, Освоено", "Если — то, В работе, навык-опора"],
    ]);
    expect(names()[1]?.[1]).toContain("Quarters, Ещё закрыт");
    expect(root().querySelector(".count")?.textContent).toBe("Освоено 2 из 3");
    expect(root().querySelectorAll(".gain")[0]?.textContent).toBe("+2 за месяц");
    expect(root().querySelector(".mosaic")?.getAttribute("lang")).toBe("ru");
    expect(cell("Лишний").querySelector(".label > span")?.hasAttribute("lang")).toBe(false);
    expect(cell("Count objects").querySelector(".label > span")?.getAttribute("lang")).toBe("en");
  });

  test("the headings are of level 2, or of the level heading-level names", async () => {
    const mosaic = await mountMosaic();
    expect(root().querySelectorAll("h2")).toHaveLength(4);
    mosaic.setAttribute("heading-level", "4");
    await settled();
    expect(root().querySelectorAll("h2")).toHaveLength(0);
    expect(root().querySelector("h4")?.textContent).toBe("Logic and reasoning");
  });

  test("without the answer, or before the graph of each of its modules, nothing is drawn", async () => {
    const mosaic = await mountMosaic({}, { cognitiveMap: null });
    expect(root().querySelectorAll("section")).toHaveLength(0);
    mosaic.modules = MODULES.slice(0, 1);
    mosaic.cognitiveMap = MAP;
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(0);
    mosaic.modules = MODULES;
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(4);
    mosaic.cognitiveMap = cognitiveMap([]);
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(0);
    expect(mosaic.getBoundingClientRect().height).toBe(0);
  });

  test("a drawn mosaic stays while a new answer waits for a graph, and goes with the answer", async () => {
    const mosaic = await mountMosaic();
    cell("Quarters").focus();
    mosaic.cognitiveMap = cognitiveMap([...MAP.modules, moduleSkills("example/later", [])]);
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(4);
    expect(root().activeElement).toBe(cell("Quarters"));
    mosaic.cognitiveMap = null;
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(0);
    mosaic.cognitiveMap = cognitiveMap([...MAP.modules, moduleSkills("example/later", [])]);
    await settled();
    expect(root().querySelectorAll("section")).toHaveLength(0);
  });

  test("a module given twice is drawn by its first graph, titles and language too", async () => {
    const renamed = {
      ...ODD_ONE_OUT,
      manifest: { ...ODD_ONE_OUT.manifest, languages: { explanation: "en" } },
      graph: { skills: {} },
    } as unknown as MosaicModule;
    await mountMosaic({}, { modules: [...MODULES, renamed] });
    expect(cell("Правда и ложь").querySelector("[lang]")?.getAttribute("lang")).toBe("ru");
  });

  test("with no window's start there is no gain", async () => {
    await mountMosaic({}, { cognitiveMap: cognitiveMap(MAP.modules) });
    for (const gain of root().querySelectorAll(".gain")) {
      expect(gain.getBoundingClientRect().width).toBe(0);
    }
  });
});

describe("the choice of a cell", () => {
  test("a tap selects the cell and rings its path; letting its window go lets it go", async () => {
    const mosaic = await mountMosaic();
    const sent: (string | null)[] = [];
    mosaic.addEventListener("skillselect", (event: SkillSelectEvent) => {
      sent.push(event.detail.skill);
      expect(Object.isFrozen(event.detail)).toBe(true);
      expect(event.composed && event.bubbles).toBe(true);
    });
    await userEvent.click(cell("Правда и ложь"));
    await settled();
    expect(mosaic.selected).toBe(LIARS);
    expect(cell("Правда и ложь").getAttribute("aria-expanded")).toBe("true");
    expect(cell("Если — то").textContent).toBe(
      "Если — то, In progress, an anchor skill, needed for “Правда и ложь”",
    );
    expect(cell("Если — то").classList.contains("ring")).toBe(true);
    expect(cell("Halves").classList.contains("ring")).toBe(false);
    await userEvent.keyboard("{Escape}");
    await settled();
    expect(mosaic.selected).toBeNull();
    expect(root().querySelectorAll(".ring")).toHaveLength(0);
    expect(cell("Если — то").textContent).toBe("Если — то, In progress, an anchor skill");
    expect(sent).toEqual([LIARS, null]);
  });

  test("Escape lets the selected cell go, and the focus stays on it", async () => {
    const mosaic = await mountMosaic();
    await userEvent.click(cell("Quarters"));
    await settled();
    await userEvent.keyboard("{Escape}");
    await settled();
    expect(mosaic.selected).toBeNull();
    expect(root().activeElement).toBe(cell("Quarters"));
  });

  test("app selects a cell by the property, which sends no event; a skill not drawn selects none", async () => {
    const mosaic = await mountMosaic({}, { selected: QUARTERS });
    let sent = 0;
    mosaic.addEventListener("skillselect", () => {
      sent += 1;
    });
    expect(cell("Quarters").getAttribute("aria-expanded")).toBe("true");
    mosaic.selected = "example/nowhere/skill/x";
    await settled();
    expect(root().querySelectorAll('[aria-expanded="true"]')).toHaveLength(0);
    expect(sent).toBe(0);
  });

  test("new data update the cells in place: the focused one keeps the focus", async () => {
    const mosaic = await mountMosaic();
    const quarters = cell("Quarters");
    quarters.focus();
    mosaic.cognitiveMap = cognitiveMap(
      MAP.modules.map((states) =>
        moduleSkills(
          states.moduleId,
          states.skills.map((state) =>
            state.skill === "quarters" ? { ...state, evidenceCount: 1 } : state,
          ),
        ),
      ),
    );
    await settled();
    expect(cell("Quarters")).toBe(quarters);
    expect(root().activeElement).toBe(quarters);
    expect(quarters.textContent).toBe("Quarters, In progress");
  });

  test("properties set before the element was registered are taken when it is", async () => {
    const name = "skill-mosaic-upgraded";
    const early = document.createElement(name) as unknown as NovatrailSkillMosaic;
    early.modules = MODULES;
    early.cognitiveMap = MAP;
    early.selected = QUARTERS;
    document.body.append(early as unknown as HTMLElement);
    try {
      customElements.define(name, class extends NovatrailSkillMosaic {});
      await settled();
      expect(Object.hasOwn(early, "modules")).toBe(false);
      expect(early.cognitiveMap).toBe(MAP);
      expect(early.selected).toBe(QUARTERS);
      expect(early.shadowRoot?.querySelectorAll("section")).toHaveLength(4);
    } finally {
      (early as unknown as HTMLElement).remove();
    }
  });
});

describe("the look", () => {
  /** A size the style runs along, read at this window's width. */
  const along = (phone: number, pad: number) => {
    const share = (window.innerWidth - 390) / 804;
    return Math.min(
      Math.max(phone + (pad - phone) * share, Math.min(phone, pad)),
      Math.max(phone, pad),
    );
  };

  test("a cell is a target of 44 px with its square on the line from the phone's 34 to the iPad's 40", async () => {
    await mountMosaic();
    const button = cell("Quarters");
    const square = button.querySelector(".sq") as HTMLElement;
    expect(button.getBoundingClientRect().width).toBe(44);
    expect(button.getBoundingClientRect().height).toBe(44);
    expect(square.getBoundingClientRect().width).toBeCloseTo(along(34, 40), 1);
    expect(line(34, 40)).toBe(
      "clamp(2.125rem, calc(2.125rem + 0.00746269 * (100vw - 24.375rem)), 2.5rem)",
    );
    expect(line(-5, -2)).toBe(
      "clamp(-0.3125rem, calc(-0.3125rem + 0.00373134 * (100vw - 24.375rem)), -0.125rem)",
    );
    expect(line(12, 12)).toBe("0.75rem");
  });

  test("each state its fill and icon colour, as app's cells", async () => {
    await mountMosaic();
    const look = (name: string) => {
      const style = getComputedStyle(cell(name).querySelector(".sq") as Element);
      return [style.backgroundColor, style.color];
    };
    expect(look("Лишний")).toEqual(["rgb(48, 161, 78)", "rgb(255, 255, 255)"]);
    expect(look("Группы")).toEqual(["rgb(255, 159, 10)", "rgb(61, 36, 0)"]);
    expect(look("Halves")).toEqual(["rgb(10, 132, 255)", "rgb(255, 255, 255)"]);
    expect(look("Share with a remainder")).toEqual(["rgb(185, 215, 255)", "rgb(10, 79, 168)"]);
    expect(look("Quarters")).toEqual(["rgb(229, 229, 234)", "rgb(99, 99, 102)"]);
    expect(look("Explain how you shared")).toEqual(["rgb(247, 240, 252)", "rgb(122, 46, 168)"]);
    expect(cell("Draw shares").querySelector("svg")).toBeNull();
  });

  test("a skill not assessed is a square of no fill framed in grey, 3:1 on the card", async () => {
    await mountMosaic();
    const style = getComputedStyle(cell("Draw shares").querySelector(".sq") as Element);
    expect([style.backgroundColor, style.borderTopColor, style.borderTopWidth]).toEqual([
      "rgba(0, 0, 0, 0)",
      "rgb(142, 142, 147)",
      "1px",
    ]);
  });

  test("two columns of areas where two of 360 px fit, one below, and nothing wider than the mosaic", async () => {
    const frame = document.createElement("div");
    document.body.append(frame);
    try {
      frame.style.width = "760px";
      await mountMosaic({}, {}, frame);
      const columns = () =>
        getComputedStyle(root().querySelector(".areas") as Element).gridTemplateColumns.split(" ")
          .length;
      expect(columns()).toBe(2);
      // An area's heading stays one line in a column of two, as in the mockup.
      for (const head of root().querySelectorAll(".head")) {
        const tops = [...head.children]
          .filter((part) => part.getBoundingClientRect().width > 0)
          .map(
            (part) => part.getBoundingClientRect().top + part.getBoundingClientRect().height / 2,
          );
        expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(2);
      }
      frame.style.width = "700px";
      await settled();
      expect(columns()).toBe(1);
      frame.style.width = "320px";
      await settled();
      for (const node of root().querySelectorAll(".area, .head, .cells")) {
        expect(node.getBoundingClientRect().right).toBeLessThanOrEqual(
          frame.getBoundingClientRect().right + 0.5,
        );
      }
    } finally {
      mountedMosaic().remove();
      frame.remove();
    }
  });

  test("the theme's paper, ink and accent reach the cards, their words and the rings", async () => {
    const theme = document.createElement("div");
    theme.style.setProperty("--novatrail-skill-map-paper", "rgb(10, 20, 30)");
    theme.style.setProperty("--novatrail-skill-map-ink", "rgb(240, 240, 240)");
    theme.style.setProperty("--novatrail-skill-map-accent", "rgb(0, 113, 227)");
    document.body.append(theme);
    try {
      await mountMosaic({}, {}, theme);
      const area = root().querySelector("section.area") as Element;
      expect(getComputedStyle(area).backgroundColor).toBe("rgb(10, 20, 30)");
      expect(getComputedStyle(area.querySelector(".name") as Element).color).toBe(
        "rgb(240, 240, 240)",
      );
      // The ring of the path to the selected skill is the accent.
      cell("Quarters").click();
      await settled();
      expect(getComputedStyle(cell("Halves").querySelector(".sq") as Element).boxShadow).toContain(
        "rgb(0, 113, 227)",
      );
      // The selected cell's frame and the anchor's diamond are the ink, seen on a dark paper.
      cell("Halves").click();
      await settled();
      expect(getComputedStyle(cell("Halves").querySelector(".sq") as Element).outlineColor).toBe(
        "rgb(240, 240, 240)",
      );
      expect(
        getComputedStyle(cell("Halves").querySelector(".diamond") as Element).backgroundColor,
      ).toBe("rgb(240, 240, 240)");
    } finally {
      mountedMosaic().remove();
      theme.remove();
    }
  });

  test("nothing moves: no transition and no animation", async () => {
    await mountMosaic();
    for (const node of root().querySelectorAll("*")) {
      const style = getComputedStyle(node);
      expect(style.transitionDuration.split(",").every((d) => Number.parseFloat(d) === 0)).toBe(
        true,
      );
      expect(style.animationName).toBe("none");
    }
  });
});

describe("accessibility", () => {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

  for (const [name, attributes, selected] of [
    ["English", {}, null],
    ["Russian", { lang: "ru" }, null],
    ["a cell selected", {}, LIARS],
  ] as const) {
    test(`axe finds no violation of WCAG 2.2 AA: ${name}`, async () => {
      await mountMosaic(attributes, { selected });
      const results = await axe.run(mountedMosaic(), { runOnly: { type: "tag", values: TAGS } });
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.html).join(" | ")}`),
      ).toEqual([]);
    });
  }

  test("Tab goes through the cells, area after area, in the order on the screen", async () => {
    await mountMosaic();
    cell("Группы").focus();
    await userEvent.tab();
    expect(root().activeElement).toBe(cell("Лишний"));
    await userEvent.tab();
    await userEvent.tab();
    expect(root().activeElement).toBe(cell("Count objects"));
  });
});
