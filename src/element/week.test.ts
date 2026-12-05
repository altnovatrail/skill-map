import axe from "axe-core";
import { describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { GOAL, LAST_WEEK, MODULES, ODD_ONE_OUT, THIS_WEEK } from "../core/mosaic.fixture.js";
import { line } from "./mosaic-styles.js";
import { cells, mountedWeek, mountWeek, root, row, settled, useWeek } from "./week.fixture.js";
import { type AreaSelectEvent, NovatrailSkillWeek } from "./week.js";

// The map of a week on the synthetic cognitive map: a row per area as the week stood, the cells
// mastered in it ringed against the week before, the row pressed and its event, its words in each
// language, its look as the mockup's at both widths, and axe-core on it.

useWeek();

const TITLES = ["Logic and reasoning", "Numbers and counting", "Language and speech", "Creativity"];

/** The words of each row: its initial or number, title and count. */
const words = () =>
  [...root().querySelectorAll("button.row")].map((button) => [
    button.querySelector(".ini")?.textContent,
    button.querySelector(".name")?.textContent,
    button.querySelector(".count")?.textContent,
  ]);

describe("what the map of a week draws", () => {
  test("a row per area in the mosaic's order: the goal's star or its initial, title and count", async () => {
    await mountWeek();
    expect(words()).toEqual([
      ["★", "Logic and reasoning", "2 of 3 mastered"],
      ["N", "Numbers and counting", "2 of 6 mastered"],
      ["La", "Language and speech", "0 of 0 mastered"],
      ["C", "Creativity", "0 of 0 mastered"],
    ]);
    expect(row("Logic and reasoning").querySelector(".ini")?.classList.contains("goal")).toBe(true);
    expect(row("Numbers and counting").querySelector(".ini")?.classList.contains("goal")).toBe(
      false,
    );
  });

  test("the cells stand in their state of that week, those mastered in it ringed", async () => {
    await mountWeek();
    expect(cells("Logic and reasoning")).toEqual(["review", "mastered*", "practising"]);
    expect(cells("Numbers and counting")).toEqual([
      "mastered",
      "review*",
      "practising",
      "locked",
      "ready",
      "locked",
    ]);
    expect(cells("Language and speech")).toEqual(["rubric"]);
    expect(cells("Creativity")).toEqual(["none"]);
    // The week before, by its own end: count-objects mastered then, its review due only since.
    mountedWeek().week = LAST_WEEK;
    mountedWeek().previousWeek = null;
    await settled();
    expect(cells("Numbers and counting")).toEqual([
      "mastered",
      "practising",
      "practising",
      "locked",
      "locked",
      "locked",
    ]);
    expect(words().map(([, , count]) => count)).toEqual([
      "1 of 3 mastered",
      "1 of 6 mastered",
      "0 of 0 mastered",
      "0 of 0 mastered",
    ]);
  });

  test("a week with nothing new rings no cell, and neither does the first week of the answer", async () => {
    await mountWeek({}, { previousWeek: THIS_WEEK });
    expect(root().querySelectorAll(".hc.ring")).toHaveLength(0);
    mountedWeek().previousWeek = null;
    await settled();
    expect(root().querySelectorAll(".hc.ring")).toHaveLength(0);
    mountedWeek().previousWeek = LAST_WEEK;
    await settled();
    expect(root().querySelectorAll(".hc.ring")).toHaveLength(2);
  });

  test("with no goal every row has its initial", async () => {
    await mountWeek({}, { goal: null });
    expect(words().map(([initial]) => initial)).toEqual(["Lo", "N", "La", "C"]);
    expect(root().querySelectorAll(".ini.goal")).toHaveLength(0);
    expect(mountedWeek().goal).toBeNull();
    // An empty code, or anything but a code, is no goal either.
    for (const none of ["", [{ item: { case: "area", value: "logic" } }]]) {
      mountedWeek().goal = none as unknown as string;
      await settled();
      expect([mountedWeek().goal, root().querySelectorAll(".ini.goal").length]).toEqual([null, 0]);
    }
  });

  test("the star moves with the goal, and the row it leaves has its initial again", async () => {
    await mountWeek();
    mountedWeek().goal = "numbers";
    await settled();
    expect(words().map(([initial]) => initial)).toEqual(["Lo", "★", "La", "C"]);
    const left = row("Logic and reasoning").querySelector(".ini") as Element;
    expect([left.getAttribute("aria-hidden"), left.hasAttribute("role")]).toEqual(["true", false]);
    expect(left.hasAttribute("aria-label")).toBe(false);
    expect(row("Numbers and counting").querySelector(".ini")?.getAttribute("aria-label")).toBe(
      "The goal",
    );
  });

  test("in Russian the titles and counts are Russian", async () => {
    await mountWeek({ lang: "ru" });
    expect(words()[1]).toEqual(["Ч", "Числа и счёт", "Освоено 2 из 6"]);
    expect(words()[0]?.[0]).toBe("★");
    expect(row("Логика и рассуждение").querySelector(".ini")?.getAttribute("aria-label")).toBe(
      "Цель",
    );
    expect(root().querySelector(".week")?.getAttribute("lang")).toBe("ru");
  });

  test("without the week, or before the graph of each of its modules, nothing is drawn and nothing is high", async () => {
    await mountWeek({}, { week: null });
    expect(root().querySelectorAll("button")).toHaveLength(0);
    expect(mountedWeek().getBoundingClientRect().height).toBe(0);
    mountedWeek().week = THIS_WEEK;
    mountedWeek().modules = [ODD_ONE_OUT];
    await settled();
    expect(root().querySelectorAll("button")).toHaveLength(0);
    expect(mountedWeek().getBoundingClientRect().height).toBe(0);
    mountedWeek().modules = MODULES;
    await settled();
    expect(root().querySelectorAll("button.row")).toHaveLength(4);
  });

  test("a drawn map stays while a new week waits for a graph, and goes with the week", async () => {
    await mountWeek();
    mountedWeek().modules = [ODD_ONE_OUT];
    await settled();
    expect(root().querySelectorAll("button.row")).toHaveLength(4);
    mountedWeek().week = null;
    await settled();
    expect(root().querySelectorAll("button.row")).toHaveLength(0);
    expect(root().querySelector(".week")?.hasAttribute("lang")).toBe(false);
  });

  test("a new week updates the rows and cells in place: the focused row keeps the focus", async () => {
    await mountWeek();
    const numbers = row("Numbers and counting");
    const square = numbers.querySelectorAll(".hc")[1];
    numbers.focus();
    mountedWeek().week = LAST_WEEK;
    mountedWeek().previousWeek = null;
    await settled();
    expect(row("Numbers and counting")).toBe(numbers);
    expect(numbers.querySelectorAll(".hc")[1]).toBe(square);
    expect((square as HTMLElement).dataset.state).toBe("practising");
    expect(root().activeElement).toBe(numbers);
  });

  test("properties set before the element was registered are taken when it is", async () => {
    const name = "skill-week-upgraded";
    const early = document.createElement(name) as unknown as NovatrailSkillWeek;
    early.modules = MODULES;
    early.week = THIS_WEEK;
    early.previousWeek = LAST_WEEK;
    early.goal = GOAL;
    early.area = "numbers";
    document.body.append(early as unknown as HTMLElement);
    try {
      customElements.define(name, class extends NovatrailSkillWeek {});
      await settled();
      expect(Object.hasOwn(early, "modules")).toBe(false);
      expect(early.week).toBe(THIS_WEEK);
      expect(early.previousWeek).toBe(LAST_WEEK);
      expect(early.area).toBe("numbers");
      expect(early.shadowRoot?.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    } finally {
      (early as unknown as HTMLElement).remove();
    }
  });
});

describe("the row pressed", () => {
  test("the area of the property is pressed, and an assignment sends no event", async () => {
    const heard: string[] = [];
    document.addEventListener("areaselect", (event) => heard.push(event.detail.area));
    await mountWeek({}, { area: "numbers" });
    const pressed = () =>
      [...root().querySelectorAll("button.row")].map((b) => b.getAttribute("aria-pressed"));
    expect(pressed()).toEqual(["false", "true", "false", "false"]);
    mountedWeek().area = "gone";
    await settled();
    expect(pressed()).toEqual(["false", "false", "false", "false"]);
    expect(heard).toEqual([]);
  });

  test("a tap presses the row and sends areaselect, bubbling out of the shadow; again on the row pressed", async () => {
    await mountWeek();
    const heard: AreaSelectEvent[] = [];
    document.body.addEventListener("areaselect", (event) => heard.push(event));
    await userEvent.click(row("Creativity"));
    await settled();
    expect(mountedWeek().area).toBe("creativity");
    expect(row("Creativity").getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(row("Creativity"));
    expect(heard.map((event) => event.detail.area)).toEqual(["creativity", "creativity"]);
    const [first] = heard;
    expect(first?.bubbles && first.composed).toBe(true);
    expect(Object.isFrozen(first?.detail)).toBe(true);
    expect(first?.target).toBe(mountedWeek());
  });

  test("the keyboard reaches each row by Tab and presses it by Enter or Space", async () => {
    await mountWeek();
    const heard: string[] = [];
    mountedWeek().addEventListener("areaselect", (event) => heard.push(event.detail.area));
    row("Logic and reasoning").focus();
    await userEvent.tab();
    expect(root().activeElement).toBe(row("Numbers and counting"));
    await userEvent.keyboard("{Enter}");
    await userEvent.tab();
    await userEvent.keyboard(" ");
    expect(heard).toEqual(["numbers", "language"]);
  });

  test("a row is named by the goal's star, its title and its count; its cells are hidden", async () => {
    await mountWeek();
    /** The words a row is named by: each part read out, an image by its label. */
    const named = (button: Element) =>
      [...button.querySelectorAll(".top *:not(.words)")]
        .filter((node) => node.closest("[aria-hidden='true']") === null)
        .map((node) => node.getAttribute("aria-label") ?? node.textContent)
        .join("");
    expect(named(row("Logic and reasoning"))).toBe(
      "The goal, Logic and reasoning, 2 of 3 mastered",
    );
    expect(named(row("Creativity"))).toBe("Creativity, 0 of 0 mastered");
    expect(row("Logic and reasoning").querySelector(".ini")?.getAttribute("role")).toBe("img");
    expect(row("Creativity").hasAttribute("aria-label")).toBe(false);
    for (const list of root().querySelectorAll(".cells")) {
      expect(list.getAttribute("aria-hidden")).toBe("true");
    }
    expect(root().querySelector("ul.rows")).not.toBeNull();
  });
});

/** A colour as this browser computes it, a mix of the theme's defaults among them. */
function computed(colour: string): string {
  const probe = document.createElement("div");
  probe.style.backgroundColor = colour;
  document.body.append(probe);
  const value = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return value;
}

describe("the look", () => {
  /** A size the style runs along, read at this window's width. */
  const along = (phone: number, pad: number) => {
    const share = (window.innerWidth - 390) / 804;
    return Math.min(
      Math.max(phone + (pad - phone) * share, Math.min(phone, pad)),
      Math.max(phone, pad),
    );
  };

  /** Mounts the map in a frame of the width given. */
  async function inWidth(width: number) {
    const frame = document.createElement("div");
    frame.style.width = `${width}px`;
    document.body.append(frame);
    await mountWeek({}, { area: "numbers" }, frame);
    return frame;
  }

  test("narrow, a row is a card of the paper, its words over its cells, the one pressed framed in the accent", async () => {
    const frame = await inWidth(358);
    try {
      const numbers = getComputedStyle(row("Numbers and counting"));
      expect(numbers.flexDirection).toBe("column");
      expect(numbers.backgroundColor).toBe(computed("color-mix(in srgb, #1d4ed8 10%, #fff)"));
      expect(numbers.borderTopColor).toBe("rgb(29, 78, 216)");
      const logic = getComputedStyle(row("Logic and reasoning"));
      expect(logic.backgroundColor).toBe("rgb(255, 255, 255)");
      const top = row("Logic and reasoning").querySelector(".top") as Element;
      const list = row("Logic and reasoning").querySelector(".cells") as Element;
      expect(list.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        top.getBoundingClientRect().bottom,
      );
    } finally {
      frame.remove();
    }
  });

  test("from 34 rem, a row is one line, its words a column of 150 px, the one pressed grey", async () => {
    const frame = await inWidth(700);
    try {
      const numbers = getComputedStyle(row("Numbers and counting"));
      expect(numbers.flexDirection).toBe("row");
      expect(numbers.backgroundColor).toBe(computed("color-mix(in srgb, #1d1d1f 6%, #fff)"));
      expect(numbers.borderTopColor).toBe("rgba(0, 0, 0, 0)");
      const label = row("Numbers and counting").querySelector(".words") as Element;
      expect(label.getBoundingClientRect().width).toBe(150);
      const ini = row("Numbers and counting").querySelector(".ini") as Element;
      expect(getComputedStyle(ini).backgroundColor).toBe("rgb(255, 255, 255)");
      const top = row("Logic and reasoning").querySelector(".top") as Element;
      const list = row("Logic and reasoning").querySelector(".cells") as Element;
      expect(list.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        top.getBoundingClientRect().right,
      );
    } finally {
      frame.remove();
    }
  });

  test("the cells run on the line from the phone's 15 px to the iPad's 22, in the mosaic's colours", async () => {
    await mountWeek();
    const square = row("Logic and reasoning").querySelector(".hc") as Element;
    const { width } = square.getBoundingClientRect();
    expect(width).toBeCloseTo(along(15, 22), 1);
    expect(line(15, 22)).toBe(
      "clamp(0.9375rem, calc(0.9375rem + 0.00870647 * (100vw - 24.375rem)), 1.375rem)",
    );
    const look = (title: string, index: number) => {
      const style = getComputedStyle(row(title).querySelectorAll(".hc")[index] as Element);
      return [style.backgroundColor, style.color];
    };
    expect(look("Logic and reasoning", 1)).toEqual(["rgb(48, 161, 78)", "rgb(255, 255, 255)"]);
    expect(look("Logic and reasoning", 0)).toEqual(["rgb(255, 159, 10)", "rgb(61, 36, 0)"]);
    const none = getComputedStyle(row("Creativity").querySelector(".hc") as Element);
    expect([none.backgroundColor, none.borderTopColor]).toEqual([
      "rgba(0, 0, 0, 0)",
      "rgb(142, 142, 147)",
    ]);
  });

  test("a cell mastered in the week is ringed in the accent over the row's own ground", async () => {
    await mountWeek({}, { area: "numbers" });
    const ringed = getComputedStyle(
      row("Logic and reasoning").querySelectorAll(".hc")[1] as Element,
    );
    expect(ringed.boxShadow).toContain("rgb(29, 78, 216)");
    expect(ringed.boxShadow).toContain("rgb(255, 255, 255)");
    const pressed = row("Numbers and counting");
    const onPressed = getComputedStyle(pressed.querySelectorAll(".hc")[1] as Element).boxShadow;
    expect(onPressed).not.toContain("rgb(255, 255, 255)");
    expect(onPressed).toContain(getComputedStyle(pressed).backgroundColor);
    const plain = getComputedStyle(row("Logic and reasoning").querySelector(".hc") as Element);
    expect(plain.boxShadow).toBe("none");
  });

  test("a cell's colour follows a new week in 0.3 s; nothing else moves", async () => {
    await mountWeek();
    for (const node of root().querySelectorAll("*")) {
      const style = getComputedStyle(node);
      const durations = style.transitionDuration.split(",").map((d) => Number.parseFloat(d));
      if (node.classList.contains("hc")) {
        expect(style.transitionProperty).toBe("background-color");
        expect(durations).toEqual([0.3]);
      } else {
        expect(durations.every((d) => d === 0)).toBe(true);
      }
      expect(style.animationName).toBe("none");
    }
  });

  test("the theme's paper, ink and accent reach the rows, their words and the rings", async () => {
    const theme = document.createElement("div");
    theme.style.setProperty("--novatrail-skill-map-paper", "rgb(10, 20, 30)");
    theme.style.setProperty("--novatrail-skill-map-ink", "rgb(240, 240, 240)");
    theme.style.setProperty("--novatrail-skill-map-accent", "rgb(0, 113, 227)");
    document.body.append(theme);
    try {
      await mountWeek({}, {}, theme);
      const logic = getComputedStyle(row("Logic and reasoning"));
      expect(logic.backgroundColor).toBe("rgb(10, 20, 30)");
      expect(logic.color).toBe("rgb(240, 240, 240)");
      const goal = row("Logic and reasoning").querySelector(".ini") as Element;
      expect(getComputedStyle(goal).backgroundColor).toBe("rgb(0, 113, 227)");
      const ringed = row("Logic and reasoning").querySelectorAll(".hc")[1] as Element;
      expect(getComputedStyle(ringed).boxShadow).toContain("rgb(0, 113, 227)");
    } finally {
      mountedWeek().remove();
      theme.remove();
    }
  });
});

describe("accessibility", () => {
  const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

  for (const [name, attributes, area, width] of [
    ["English, wide", {}, null, 700],
    ["Russian, narrow, a row pressed", { lang: "ru" }, "numbers", 358],
  ] as const) {
    test(`axe finds no violation of WCAG 2.2 AA: ${name}`, async () => {
      const frame = document.createElement("div");
      frame.style.width = `${width}px`;
      document.body.append(frame);
      try {
        await mountWeek(attributes, { area }, frame);
        const results = await axe.run(mountedWeek(), { runOnly: { type: "tag", values: TAGS } });
        expect(
          results.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.html).join(" | ")}`),
        ).toEqual([]);
      } finally {
        frame.remove();
      }
    });
  }

  test("a row is a target of 44 px at least", async () => {
    await mountWeek({}, { area: "numbers" });
    for (const title of TITLES) {
      const { height } = row(title).getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });
});
