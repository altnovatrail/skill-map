// What the mosaic's tests share: a mosaic of the synthetic cognitive map mounted on the page, its
// cells found by their names, and the device's time held at the fixture's NOW. useMosaic
// registers the hooks that hold the time and take the mosaic off after a test.

import { afterEach, beforeEach, vi } from "vitest";
import { GOAL, MAP, MODULES, NOW } from "../core/mosaic.fixture.js";
import { MOSAIC_TAG, type NovatrailSkillMosaic } from "./mosaic.js";

/** Lets the element follow what was assigned: it updates once, after the task. */
export const settled = () => new Promise((resolve) => setTimeout(resolve));

let mosaic: NovatrailSkillMosaic | undefined;

/** A mosaic of the synthetic map on the page, with the attributes and data given. */
export async function mountMosaic(
  attributes: Readonly<Record<string, string>> = {},
  data: Partial<Pick<NovatrailSkillMosaic, "modules" | "cognitiveMap" | "goal" | "selected">> = {},
  parent: HTMLElement = document.body,
): Promise<NovatrailSkillMosaic> {
  mosaic = document.createElement(MOSAIC_TAG);
  for (const [name, value] of Object.entries(attributes)) mosaic.setAttribute(name, value);
  mosaic.modules = data.modules ?? MODULES;
  mosaic.cognitiveMap = data.cognitiveMap === undefined ? MAP : data.cognitiveMap;
  mosaic.goal = data.goal ?? GOAL;
  mosaic.selected = data.selected ?? null;
  parent.append(mosaic);
  await settled();
  return mosaic;
}

/** The mosaic the test mounted last. */
export function mountedMosaic(): NovatrailSkillMosaic {
  if (mosaic === undefined) throw new Error("no mosaic is mounted");
  return mosaic;
}

export const root = () => mountedMosaic().shadowRoot as ShadowRoot;

/** The cell whose name begins with the words given: its title and state. */
export function cell(name: string): HTMLButtonElement {
  const found = [...root().querySelectorAll<HTMLButtonElement>("button.tap")].find((button) =>
    (button.textContent ?? "").startsWith(name),
  );
  if (found === undefined) throw new Error(`no cell is named «${name}…»`);
  return found;
}

/** The names of the cells of each area, by the area's heading. */
export function names(): [string, string[]][] {
  return [...root().querySelectorAll("section.area")].map((section) => [
    section.querySelector(".name")?.textContent ?? "",
    [...section.querySelectorAll("button.tap")].map((button) => button.textContent ?? ""),
  ]);
}

/** The hooks of a file of the mosaic's tests: the time held at NOW, and the mosaic taken off. */
export function useMosaic(): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    mosaic?.remove();
    mosaic = undefined;
    vi.useRealTimers();
  });
}
