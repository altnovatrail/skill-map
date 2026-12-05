// What the tests of the map of a week share: a map of the synthetic cognitive map's current week
// against the week before mounted on the page, its rows found by their titles, and the device's
// time held at the fixture's NOW. useWeek registers the hooks that hold the time and take the map
// off after a test.

import { afterEach, beforeEach, vi } from "vitest";
import { GOAL, LAST_WEEK, MODULES, NOW, THIS_WEEK } from "../core/mosaic.fixture.js";
import { type NovatrailSkillWeek, WEEK_TAG } from "./week.js";

/** Lets the element follow what was assigned: it updates once, after the task. */
export const settled = () => new Promise((resolve) => setTimeout(resolve));

let week: NovatrailSkillWeek | undefined;

/** A map of a week on the page, with the attributes and data given. */
export async function mountWeek(
  attributes: Readonly<Record<string, string>> = {},
  data: Partial<
    Pick<NovatrailSkillWeek, "modules" | "week" | "previousWeek" | "goal" | "area">
  > = {},
  parent: HTMLElement = document.body,
): Promise<NovatrailSkillWeek> {
  week = document.createElement(WEEK_TAG);
  for (const [name, value] of Object.entries(attributes)) week.setAttribute(name, value);
  week.modules = data.modules ?? MODULES;
  week.week = data.week === undefined ? THIS_WEEK : data.week;
  week.previousWeek = data.previousWeek === undefined ? LAST_WEEK : data.previousWeek;
  week.goal = data.goal === undefined ? GOAL : data.goal;
  week.area = data.area ?? null;
  parent.append(week);
  await settled();
  return week;
}

/** The map the test mounted last. */
export function mountedWeek(): NovatrailSkillWeek {
  if (week === undefined) throw new Error("no map of a week is mounted");
  return week;
}

export const root = () => mountedWeek().shadowRoot as ShadowRoot;

/** The row of the area whose title is given. */
export function row(title: string): HTMLButtonElement {
  const found = [...root().querySelectorAll<HTMLButtonElement>("button.row")].find(
    (button) => button.querySelector(".name")?.textContent === title,
  );
  if (found === undefined) throw new Error(`no row is titled «${title}»`);
  return found;
}

/** The states of a row's cells, a ringed one marked by a «*» after its state. */
export function cells(title: string): string[] {
  return [...row(title).querySelectorAll<HTMLElement>(".hc")].map(
    (cell) => `${cell.dataset.state}${cell.classList.contains("ring") ? "*" : ""}`,
  );
}

/** The hooks of a file of the map's tests: the time held at NOW, and the map taken off. */
export function useWeek(): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    week?.remove();
    week = undefined;
    vi.useRealTimers();
  });
}
