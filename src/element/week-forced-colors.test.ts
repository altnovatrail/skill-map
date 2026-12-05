import { expect, test } from "vitest";
import { mountWeek, row, useWeek } from "./week.fixture.js";

// The map of a week with forced colours, in a browser context that is in the mode from the start:
// the rows and cells are framed in the system's text colour, and the row pressed and the cells
// mastered in the week stand apart by the system's highlight, whatever the consumer's theme.

useWeek();

/** The colour a system colour keyword computes to here, read off an element of the page. */
function system(keyword: string): string {
  const swatch = document.createElement("div");
  swatch.style.color = keyword;
  document.body.append(swatch);
  const colour = getComputedStyle(swatch).color;
  swatch.remove();
  return colour;
}

test("with forced colours the rows and cells are framed, the row pressed lined and the ringed cells highlighted", async () => {
  expect(matchMedia("(forced-colors: active)").matches).toBe(true);
  await mountWeek({}, { area: "numbers" });
  const logic = getComputedStyle(row("Logic and reasoning"));
  expect([logic.borderTopColor, logic.borderTopWidth]).toEqual([system("CanvasText"), "1px"]);
  const numbers = getComputedStyle(row("Numbers and counting"));
  expect([numbers.borderTopColor, numbers.borderTopWidth]).toEqual([system("Highlight"), "1px"]);
  expect([numbers.outlineColor, numbers.outlineStyle, numbers.outlineWidth]).toEqual([
    system("Highlight"),
    "solid",
    "2px",
  ]);
  const [plain, ringed] = [...row("Numbers and counting").querySelectorAll(".hc")].map((cell) =>
    getComputedStyle(cell),
  );
  expect(plain?.borderTopColor).toBe(system("CanvasText"));
  expect(plain?.color).toBe(system("CanvasText"));
  expect(plain?.outlineStyle).toBe("none");
  expect([ringed?.outlineColor, ringed?.outlineStyle]).toEqual([system("Highlight"), "solid"]);
  const goal = row("Logic and reasoning").querySelector(".ini") as Element;
  expect(getComputedStyle(goal).borderTopColor).toBe(system("CanvasText"));
});
