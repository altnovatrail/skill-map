import { expect, test } from "vitest";
import { cell, mountMosaic, root, useMosaic } from "./mosaic.fixture.js";

// The mosaic with forced colours, in a browser context that is in the mode from the start: the
// cells are framed in the system's text colour, and the goal's marks, the rings and the selected
// cell stand apart by the system's highlight, whatever the consumer's theme; so do a skill's
// window, its goal's tag and its buttons.

useMosaic();

/** The colour a system colour keyword computes to here, read off an element of the page. */
function system(keyword: string): string {
  const swatch = document.createElement("div");
  swatch.style.color = keyword;
  document.body.append(swatch);
  const colour = getComputedStyle(swatch).color;
  swatch.remove();
  return colour;
}

test("with forced colours the cells, the rings and the goal's marks take the system's colours", async () => {
  expect(matchMedia("(forced-colors: active)").matches).toBe(true);
  await mountMosaic({}, { selected: "example/fair-shares/skill/quarters" });
  const square = (name: string) => getComputedStyle(cell(name).querySelector(".sq") as Element);
  expect(square("Count objects").borderTopColor).toBe(system("CanvasText"));
  expect(square("Count objects").color).toBe(system("CanvasText"));
  expect(square("Halves").outlineColor).toBe(system("Highlight"));
  expect(square("Quarters").outlineColor).toBe(system("Highlight"));
  expect(square("Quarters").outlineWidth).toBe("3px");
  const star = cell("Quarters").querySelector(".star") as Element;
  expect(getComputedStyle(star).backgroundColor).toBe(system("Highlight"));
  expect(getComputedStyle(star.querySelector("svg") as Element).fill).toBe(system("HighlightText"));
  const diamond = cell("Halves").querySelector(".diamond") as Element;
  expect(getComputedStyle(diamond).backgroundColor).toBe(system("CanvasText"));
  const goal = root().querySelector("section.goal") as Element;
  expect(getComputedStyle(goal).outlineColor).toBe(system("Highlight"));
  const part = root().querySelector('.bar > [data-state="mastered"]') as Element;
  expect(getComputedStyle(part).backgroundColor).toBe(system("CanvasText"));
});

test("with forced colours the window is framed, its goal's tag and steps highlighted, its buttons bordered", async () => {
  await mountMosaic({ "goal-edit": "open" }, { selected: "example/fair-shares/skill/quarters" });
  const dialog = root().querySelector("dialog.pop") as HTMLDialogElement;
  expect(dialog.open).toBe(true);
  expect(getComputedStyle(dialog).borderTopColor).toBe(system("CanvasText"));
  const tag = dialog.querySelector(".tag-goal") as Element;
  expect(getComputedStyle(tag).backgroundColor).toBe(system("Highlight"));
  expect(getComputedStyle(tag).color).toBe(system("HighlightText"));
  const step = dialog.querySelector(".step-i") as Element;
  expect(getComputedStyle(step).backgroundColor).toBe(system("Highlight"));
  for (const button of dialog.querySelectorAll(".go")) {
    expect(getComputedStyle(button).borderTopWidth).toBe("2px");
  }
  const locked = dialog.querySelector(".go:disabled") as Element;
  expect(getComputedStyle(locked).color).toBe(system("GrayText"));
  const square = dialog.querySelector(".tag-sq") as Element;
  expect(getComputedStyle(square).borderTopColor).toBe(system("CanvasText"));
});
