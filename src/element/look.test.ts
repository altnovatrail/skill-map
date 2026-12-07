import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { GRAPH, NO_TASKS } from "../core/fair-shares.fixture.js";
import { ICONS, type IconValue } from "./icons.js";
import {
  button,
  examples,
  mount,
  mounted,
  settled,
  shadow,
  sheet,
  tile,
  useMap,
} from "./map.fixture.js";

// How the map looks: an icon beside each state's word, each state's own colours, a chosen skill's
// chain lit and the rest dimmed, targets of 44 by 44 CSS pixels, a map that wraps at 320 CSS pixels,
// the consumer's theme by custom properties, the sheet of a skill's examples beside the card's
// links or under its action, and nothing that moves but a skeleton's light.

useMap();

/** A computed colour of a node. */
const colour = (node: Element, property: "color" | "background-color" | "border-top-color") =>
  getComputedStyle(node).getPropertyValue(property);

/** The contrast of two colours by WCAG's relative luminance, each as its channels of 0 to 255. */
function contrast(one: readonly number[], other: readonly number[]): number {
  const luminance = (rgb: readonly number[]) => {
    const [r = 0, g = 0, b = 0] = rgb.map((channel) => {
      const c = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

/** The value of the icon a node shows, by its paths. */
function iconOf(node: Element | null | undefined): IconValue | undefined {
  const svg = node?.querySelector("svg.icon");
  if (svg === null || svg === undefined) return undefined;
  const d = [...svg.querySelectorAll("path")].map((path) => path.getAttribute("d"));
  return (Object.keys(ICONS) as IconValue[]).find(
    (value) => JSON.stringify(ICONS[value].paths) === JSON.stringify(d),
  );
}

test("the card is as wide as the map at the foot of the window, an anchor skill's too", async () => {
  // A window wider than the frame, so that nothing scrolls sideways.
  await page.viewport(1000, 800);
  const frame = document.createElement("div");
  frame.style.width = "900px";
  document.body.append(frame);
  try {
    await mount({ view: "learner" }, undefined, frame);
    for (const name of ["Multiplication table, Held", "Halves, In progress"]) {
      await userEvent.click(tile(name));
      const map = (shadow().querySelector(".map") as HTMLElement).getBoundingClientRect();
      const card = (shadow().getElementById("details") as HTMLElement).getBoundingClientRect();
      expect(card.left, name).toBeCloseTo(map.left, 0);
      expect(card.right, name).toBeCloseTo(map.right, 0);
      expect(card.bottom, name).toBeLessThanOrEqual(window.innerHeight);
    }
  } finally {
    mounted().remove();
    frame.remove();
    await page.viewport(414, 896);
  }
});

test("each state, mark and holding has its own icon beside its word, hidden from the tree of accessibility", async () => {
  await mount();
  const shown: [string, IconValue][] = [
    ["Multiplication table, Held", "held"],
    ["Count objects, Mastered", "mastered"],
    ["Draw shares, Not assessed", "none"],
    ["Equal groups, Time to review", "review"],
    ["Explain how you shared, Feedback by criteria", "rubric"],
    ["Halves, In progress", "practising"],
    ["Share with a remainder, Ready to start", "ready"],
    ["Quarters, Locked", "locked"],
  ];
  for (const [name, value] of shown) expect(iconOf(button(name)), name).toBe(value);
  for (const svg of shadow().querySelectorAll("svg")) {
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.querySelector("title")).toBeNull();
    expect(svg.hasAttribute("style")).toBe(false);
  }
  await userEvent.click(tile("Quarters, Locked"));
  expect(iconOf(shadow().getElementById("details"))).toBe("locked");
});

test("a skill that needs the tutor is grey as a locked one, by the hourglass, in its tile, the legend and its card", async () => {
  await mount({ view: "learner" }, NO_TASKS);
  const halves = button("Halves, Needs the tutor");
  expect(iconOf(halves)).toBe("no-tasks");
  expect(ICONS["no-tasks"].name).toBe("hourglass-empty-outline-rounded");
  // The look of a locked skill: its fill, and its word 4.9:1 on it.
  expect(colour(halves, "background-color")).toBe("rgb(245, 245, 247)");
  expect(colour(halves, "border-top-color")).toBe("rgb(229, 229, 234)");
  expect(colour(halves.querySelector(".word") as Element, "color")).toBe("rgb(110, 110, 115)");
  const note = shadow().querySelector(".legend-note") as Element;
  expect(iconOf(note)).toBe("no-tasks");
  // The line under the legend: the ink mixed toward the paper, as a tier's heading, on the paper.
  const [r = 0, g = 0, b = 0] = (colour(note, "color").match(/[\d.]+/g) ?? []).map(Number);
  expect(contrast([r, g, b], [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  const square = shadow().querySelector('.legend .dot[data-state="no-tasks"]') as Element;
  expect(colour(square, "background-color")).toBe("rgb(229, 229, 234)");
  await userEvent.click(tile("Halves, Needs the tutor"));
  const card = shadow().getElementById("details") as HTMLElement;
  expect(iconOf(card.querySelector(".card-status"))).toBe("no-tasks");
  const why = card.querySelector(".waits.no-tasks") as Element;
  expect(iconOf(why)).toBe("no-tasks");
  // The grey plate, and the tile's ink on it whatever the theme.
  expect(colour(why, "background-color")).toBe("rgb(245, 245, 247)");
  expect(colour(why, "color")).toBe("rgb(29, 29, 31)");
  expect(contrast([29, 29, 31], [245, 245, 247])).toBeGreaterThanOrEqual(4.5);
});

test("an anchor skill's holding has its icon in its own details and where a skill teaches it", async () => {
  await mount();
  await userEvent.click(tile("Multiplication table, Held"));
  expect(iconOf(shadow().getElementById("details"))).toBe("held");
  await userEvent.click(tile("Halves, In progress"));
  const taught = [...(shadow().getElementById("details")?.querySelectorAll("li") ?? [])].find(
    (item) => item.textContent?.startsWith("Fractions of a whole"),
  );
  expect(iconOf(taught)).toBe("not-held");
});

test("a chosen skill's chain is lit and every other tile dimmed, opaque, its words 4.5:1 at least", async () => {
  await mount();
  await userEvent.click(tile("Quarters, Locked"));
  const lit = [
    "Count objects, Mastered",
    "Explain how you shared, Feedback by criteria",
    "Halves, In progress",
  ];
  const dim = [
    "Multiplication table, Held",
    "Draw shares, Not assessed",
    "Equal groups, Time to review",
    "Share with a remainder, Ready to start",
  ];
  for (const name of lit) expect(button(name).className, name).toContain("lit");
  for (const name of dim) {
    const node = button(name);
    expect(node.className, name).toContain("dim");
    expect(colour(node, "background-color"), name).toBe("rgb(250, 250, 251)");
    // #6e6e73 on #fafafb.
    expect(colour(node, "color"), name).toBe("rgb(110, 110, 115)");
  }
  expect(contrast([110, 110, 115], [250, 250, 251])).toBeGreaterThanOrEqual(4.5);
  await userEvent.click(page.getByRole("button", { name: "Close" }));
  for (const name of [...lit, ...dim]) expect(button(name).className, name).not.toMatch(/lit|dim/);
});

test("each state has its own fill, and its word 4.5:1 on it at least", async () => {
  await mount();
  const looks: [string, number[], number[]][] = [
    ["Count objects, Mastered", [234, 248, 238], [30, 122, 53]],
    ["Equal groups, Time to review", [255, 244, 229], [178, 80, 0]],
    ["Halves, In progress", [232, 241, 254], [0, 88, 184]],
    ["Share with a remainder, Ready to start", [243, 248, 255], [0, 88, 184]],
    ["Quarters, Locked", [245, 245, 247], [110, 110, 115]],
    ["Explain how you shared, Feedback by criteria", [247, 240, 252], [122, 46, 168]],
    ["Draw shares, Not assessed", [245, 245, 247], [110, 110, 115]],
  ];
  for (const [name, fill, word] of looks) {
    const node = button(name);
    expect(colour(node, "background-color"), name).toBe(`rgb(${fill.join(", ")})`);
    expect(colour(node.querySelector(".word") as Element, "color"), name).toBe(
      `rgb(${word.join(", ")})`,
    );
    expect(contrast(word, fill), name).toBeGreaterThanOrEqual(4.5);
  }
});

test("the legend's square of a skill not assessed is a frame alone, 3:1 on the paper", async () => {
  await mount();
  const square = shadow().querySelector('.legend .dot[data-state="none"]') as Element;
  expect(colour(square, "border-top-color")).toBe("rgb(142, 142, 147)");
  expect(contrast([142, 142, 147], [255, 255, 255])).toBeGreaterThanOrEqual(3);
});

test("without state, a skill of verdict has no icon, and the marks keep theirs", async () => {
  await mount({ view: "learner" }, null);
  expect(iconOf(button("Quarters"))).toBeUndefined();
  expect(iconOf(button("Draw shares, Not assessed"))).toBe("none");
});

test("every button is 44 by 44 CSS pixels at least, the arrows of the examples too", async () => {
  const map = await mount();
  await userEvent.click(tile("Share with a remainder, Ready to start"));
  map.examples = examples("ready");
  await settled();
  const buttons = [...shadow().querySelectorAll("button")];
  expect(buttons.map((node) => node.textContent)).toContain("Practise");
  expect(buttons.filter((node) => node.classList.contains("arrow"))).toHaveLength(2);
  for (const node of buttons) {
    const { width, height } = node.getBoundingClientRect();
    expect(width, node.textContent ?? "").toBeGreaterThanOrEqual(44);
    expect(height, node.textContent ?? "").toBeGreaterThanOrEqual(44);
  }
});

test("at 320 CSS pixels nothing scrolls sideways, a long title without spaces too", async () => {
  const frame = document.createElement("div");
  frame.style.width = "320px";
  document.body.append(frame);
  try {
    const map = await mount({ view: "adult" }, undefined, frame);
    map.graph = {
      ...GRAPH,
      skills: { ...GRAPH.skills, quarters: { ...GRAPH.skills.quarters, title: "Q".repeat(120) } },
    } as typeof GRAPH;
    await settled();
    await userEvent.click(tile("Count objects, Mastered"));
    await userEvent.click(button(`${"Q".repeat(120)}, Locked`));
    // A sheet whose skeleton is wider than the card is no wider than it.
    map.examples = {
      ...examples("loading", "example/fair-shares/skill/quarters"),
      tasks: [{ lang: "en", statement: [{ picture: null, alt: "Wide", width: 900, height: 90 }] }],
    };
    await settled();
    expect(sheet()).not.toBeNull();
    // The card stands in the window, not in the map's frame: as wide as the window at most.
    const card = shadow().getElementById("details") as HTMLElement;
    for (const node of [map, ...shadow().querySelectorAll("*")]) {
      // A word clipped out of sight, there for a chip's name alone, scrolls for no one.
      const hidden = getComputedStyle(node).clipPath !== "none";
      const right = card.contains(node)
        ? document.documentElement.clientWidth
        : frame.getBoundingClientRect().right;
      if (!hidden)
        expect(node.scrollWidth, node.className).toBeLessThanOrEqual(
          node.clientWidth || (card.contains(node) ? right : 320),
        );
      expect(node.getBoundingClientRect().right, node.className).toBeLessThanOrEqual(right + 0.5);
    }
  } finally {
    frame.remove();
  }
});

test("the theme's defaults are light: ink on paper, and the accent on the chosen tile and Practise", async () => {
  await mount();
  const map = shadow().querySelector(".map") as Element;
  expect(colour(map, "color")).toBe("rgb(29, 29, 31)");
  expect(colour(map, "background-color")).toBe("rgb(255, 255, 255)");
  const chosen = button("Share with a remainder, Ready to start");
  await userEvent.click(chosen);
  expect(getComputedStyle(chosen).boxShadow).toContain("rgb(29, 78, 216)");
  const practise = page.getByRole("button", { name: "Practise" }).element();
  expect(colour(practise, "background-color")).toBe("rgb(29, 78, 216)");
  expect(colour(practise, "color")).toBe("rgb(255, 255, 255)");
  expect(colour(shadow().getElementById("details") as Element, "background-color")).toBe(
    "rgb(255, 255, 255)",
  );
});

test("the consumer's custom properties reach the shadow tree, and a value that is no colour gives none", async () => {
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-skill-map-paper", "rgb(10, 20, 30)");
  theme.style.setProperty("--novatrail-skill-map-ink", "rgb(240, 240, 240)");
  theme.style.setProperty("--novatrail-skill-map-accent", "rgb(250, 200, 0)");
  document.body.append(theme);
  try {
    await mount({ view: "learner" }, undefined, theme);
    const map = shadow().querySelector(".map") as Element;
    expect(colour(map, "color")).toBe("rgb(240, 240, 240)");
    expect(colour(map, "background-color")).toBe("rgb(10, 20, 30)");
    // A tile stands on its state's own fill, and keeps its own text whatever the ink.
    const quarters = button("Quarters, Locked");
    expect(colour(quarters, "color")).toBe("rgb(29, 29, 31)");
    await userEvent.click(quarters);
    expect(getComputedStyle(quarters).boxShadow).toContain("rgb(250, 200, 0)");
    expect(colour(shadow().getElementById("details") as Element, "background-color")).toBe(
      "rgb(10, 20, 30)",
    );
    theme.style.setProperty("--novatrail-skill-map-ink", "not a colour");
    theme.style.color = "rgb(0, 128, 0)";
    expect(colour(map, "color")).toBe("rgb(0, 128, 0)");
  } finally {
    mounted().remove();
    theme.remove();
  }
});

test("nothing moves but a skeleton's light: expanding and flipping run no transition and no animation", async () => {
  const map = await mount();
  await userEvent.click(tile("Quarters, Locked"));
  map.examples = examples("ready", "example/fair-shares/skill/quarters");
  await settled();
  await userEvent.click(page.getByRole("button", { name: "Next example" }));
  expect(shadow().getAnimations()).toEqual([]);
  for (const node of shadow().querySelectorAll("*")) {
    expect(getComputedStyle(node).transitionDuration).toBe("0s");
    expect(getComputedStyle(node).animationName).toBe("none");
  }
  map.examples = examples("loading", "example/fair-shares/skill/quarters");
  await settled();
  const moving = shadow()
    .getAnimations()
    .map((animation) => (animation.effect as KeyframeEffect).target);
  expect(moving).toEqual([...shadow().querySelectorAll(".skeleton")]);
  expect(moving).toHaveLength(1);
});

test("the skeleton's light sweeps only under prefers-reduced-motion: no-preference", async () => {
  await mount();
  const sheets = shadow().adoptedStyleSheets;
  const animated = sheets
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule instanceof CSSStyleRule || rule instanceof CSSMediaRule)
    .filter((rule) => rule.cssText.includes("animation"))
    .filter(
      (rule) => !(rule instanceof CSSMediaRule && rule.conditionText.includes("forced-colors")),
    );
  expect(animated.map((rule) => (rule as CSSMediaRule).conditionText)).toEqual([
    "(prefers-reduced-motion: no-preference)",
  ]);
});

test("the card with examples: at 1000 by 800 the sheet stands at the right of the card, its state, Practise and links at the left", async () => {
  await page.viewport(1000, 800);
  const frame = document.createElement("div");
  frame.style.width = "900px";
  document.body.append(frame);
  try {
    const map = await mount({ view: "learner" }, undefined, frame);
    await userEvent.click(tile("Share with a remainder, Ready to start"));
    map.examples = examples("ready");
    await settled();
    const box = (node: Element | null) => (node as Element).getBoundingClientRect();
    const card = shadow().getElementById("details") as HTMLElement;
    const main = box(card.querySelector(".card-main"));
    const links = box(card.querySelector(".card-links"));
    const group = box(sheet());
    expect(group.left).toBeGreaterThanOrEqual(main.right);
    expect(group.left).toBeGreaterThanOrEqual(links.right);
    expect(links.top).toBeGreaterThanOrEqual(main.bottom);
    expect(group.top).toBeCloseTo(main.top, 0);
    expect(box(card).bottom).toBeLessThanOrEqual(window.innerHeight);
    // The squared paper, its picture at its size.
    const paper = sheet()?.querySelector(".paper") as HTMLElement;
    expect(getComputedStyle(paper).backgroundImage).toContain("linear-gradient");
    const image = box(paper.querySelector("img"));
    expect([Math.round(image.width), Math.round(image.height)]).toEqual([288, 90]);
  } finally {
    mounted().remove();
    frame.remove();
    await page.viewport(414, 896);
  }
});

test("the card with examples: at 414 by 896 the sheet stands under Practise, and the links under it", async () => {
  const map = await mount();
  await userEvent.click(tile("Share with a remainder, Ready to start"));
  map.examples = examples("loading");
  await settled();
  const box = (node: Element | null) => (node as Element).getBoundingClientRect();
  const card = shadow().getElementById("details") as HTMLElement;
  const practise = box(card.querySelector(".practise"));
  const group = box(sheet());
  const links = box(card.querySelector(".card-links"));
  expect(group.top).toBeGreaterThanOrEqual(practise.bottom);
  expect(links.top).toBeGreaterThanOrEqual(group.bottom);
  expect(group.left).toBeCloseTo(practise.left, 0);
  // The skeleton has the picture's size, narrower than the paper here.
  const shape = box(sheet()?.querySelector(".skeleton") ?? null);
  expect(shape.width).toBeCloseTo(288, 0);
  expect(shape.height).toBeCloseTo(90, 0);
});

test("the focus has a ring of the accent, outside the tile", async () => {
  await mount();
  await userEvent.click(tile("Quarters, Locked"));
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  const focused = shadow().activeElement as HTMLElement;
  expect(focused.matches(":focus-visible")).toBe(true);
  const style = getComputedStyle(focused);
  expect(style.outlineStyle).toBe("solid");
  expect(style.outlineWidth).toBe("3px");
  expect(style.outlineColor).toBe("rgb(29, 78, 216)");
});
