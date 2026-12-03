// Runs inside a frame whose Content-Security-Policy allows styles and scripts from its own origin
// alone, as a strict consumer's would: it draws the mosaic of the synthetic cognitive map, selects
// a cell, which opens its window placed by the script, and tells the test what the policy refused,
// on window.cspResult.

// The imports are static: Vitest rewrites a dynamic import() into a call of its runner, which this
// frame does not have.
import { GOAL, MAP, MODULES } from "../core/mosaic.fixture.js";
import { MOSAIC_TAG } from "./mosaic.js";

const violations: string[] = [];
document.addEventListener("securitypolicyviolation", (event) => {
  violations.push(event.violatedDirective);
});

const mosaic = document.createElement(MOSAIC_TAG);
mosaic.modules = MODULES;
mosaic.cognitiveMap = MAP;
mosaic.goal = GOAL;
document.body.append(mosaic);
await new Promise((resolve) => setTimeout(resolve));
await new Promise((resolve) => setTimeout(resolve));

const root = mosaic.shadowRoot as ShadowRoot;
root.querySelector<HTMLButtonElement>("button.tap")?.click();
await new Promise((resolve) => setTimeout(resolve));
await new Promise((resolve) => setTimeout(resolve));
const bar = root.querySelector(".bar > span") as HTMLElement;
(window as unknown as { cspResult: unknown }).cspResult = {
  violations: [...violations],
  display: getComputedStyle(root.querySelector(".cells") as Element).display,
  grow: getComputedStyle(bar).flexGrow,
  sheets: root.adoptedStyleSheets.length,
  inline: root.querySelectorAll("style").length,
  selected: root.querySelectorAll('[aria-expanded="true"]').length,
  window: (root.querySelector("dialog.pop") as HTMLDialogElement).matches(":modal"),
  placed: (root.querySelector("dialog.pop") as HTMLElement).style.getPropertyValue("--fit") !== "",
};
