// Runs inside a frame whose Content-Security-Policy allows styles and scripts from its own origin
// alone, as a strict consumer's would: it draws the map of the synthetic cognitive map's current
// week, presses a row, and tells the test what the policy refused, on window.cspResult.

// The imports are static: Vitest rewrites a dynamic import() into a call of its runner, which this
// frame does not have.
import { GOAL, LAST_WEEK, MODULES, THIS_WEEK } from "../core/mosaic.fixture.js";
import { WEEK_TAG } from "./week.js";

const violations: string[] = [];
document.addEventListener("securitypolicyviolation", (event) => {
  violations.push(event.violatedDirective);
});

const week = document.createElement(WEEK_TAG);
week.modules = MODULES;
week.week = THIS_WEEK;
week.previousWeek = LAST_WEEK;
week.goal = GOAL;
document.body.append(week);
await new Promise((resolve) => setTimeout(resolve));

const root = week.shadowRoot as ShadowRoot;
root.querySelector<HTMLButtonElement>("button.row")?.click();
await new Promise((resolve) => setTimeout(resolve));
(window as unknown as { cspResult: unknown }).cspResult = {
  violations: [...violations],
  display: getComputedStyle(root.querySelector(".cells") as Element).display,
  ringed: root.querySelectorAll(".hc.ring").length,
  sheets: root.adoptedStyleSheets.length,
  inline: root.querySelectorAll("style, [style]").length,
  pressed: root.querySelectorAll('[aria-pressed="true"]').length,
};
