// What the element's tests share: the manifest of example/fair-shares, a map mounted on the page
// with its data, the tiles and the card's chips found by their role and name, and the device's time
// held at the fixture's NOW. useMap registers the hooks that hold the time and take the map off after a test.

import { afterEach, beforeEach, vi } from "vitest";
import { page } from "vitest/browser";
import { GRAPH, MODULE, NOW, SKILL_MAP, TIERS } from "../core/fair-shares.fixture.js";
import { type NovatrailSkillMap, TAG } from "./index.js";

export const MANIFEST = {
  module_format_version: "0.10",
  id: MODULE,
  version: "1.0.0",
  title: "Fair shares",
  subject: "mathematics",
  audience: { grades: [2] },
  languages: { explanation: "en" },
  bands: [{ id: "b1", title: "Starter" }],
} as unknown as NovatrailSkillMap["manifest"];

/** Lets the element follow what was assigned: it updates once, after the task. */
export const settled = () => new Promise((resolve) => setTimeout(resolve));

let map: NovatrailSkillMap | undefined;

/** The learner's view, the attributes a test mounts the map with unless it names others. */
const LEARNER: Readonly<Record<string, string>> = { view: "learner" };

/** A map of example/fair-shares on the page, with the attributes and the state given. */
export async function mount(
  attributes: Readonly<Record<string, string>> = LEARNER,
  state: NovatrailSkillMap["skillMap"] = SKILL_MAP,
  parent: HTMLElement = document.body,
): Promise<NovatrailSkillMap> {
  map = document.createElement(TAG);
  for (const [name, value] of Object.entries(attributes)) map.setAttribute(name, value);
  map.graph = GRAPH;
  map.tiers = TIERS;
  map.manifest = MANIFEST;
  map.skillMap = state;
  parent.append(map);
  await settled();
  return map;
}

/** A map the test builds itself, taken off after it as a mounted one is. */
export function adopt(element: NovatrailSkillMap): NovatrailSkillMap {
  map = element;
  return element;
}

/** The map the test mounted last. */
export function mounted(): NovatrailSkillMap {
  if (map === undefined) throw new Error("no map is mounted");
  return map;
}

/** The button of the class given with the accessible name given: a tile and a chip may share it. */
function named(kind: "tile" | "chip", name: string) {
  const found = page
    .getByRole("button", { name, exact: true })
    .elements()
    .find((node) => node.classList.contains(kind));
  if (found === undefined) throw new Error(`no ${kind} is named «${name}»`);
  return page.elementLocator(found);
}

export const tile = (name: string) => named("tile", name);
export const chip = (name: string) => named("chip", name);
export const button = (name: string) => tile(name).element() as HTMLButtonElement;
/** The names of the chips of the card, in its order. */
export const chips = () =>
  [...(mounted().shadowRoot?.querySelectorAll(".chip") ?? [])].map((node) => node.textContent);
export const shadow = () => mounted().shadowRoot as ShadowRoot;

/** The hooks of a file of the element's tests: the time held at NOW, and the map taken off. */
export function useMap(): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    map?.remove();
    map = undefined;
    vi.useRealTimers();
  });
}

/** A picture the tests load without the network: a blank SVG of the size given. */
export const picture = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`)}`;

/**
 * Three examples of share-with-remainder, as app gives them after skillopen: the first with a
 * picture of 288 by 90, the second with one of no size, the third text alone.
 */
export function examples(
  state: "loading" | "ready",
  skill = `${MODULE}/skill/share-with-remainder`,
): NonNullable<NovatrailSkillMap["examples"]> {
  const ready = state === "ready";
  return {
    skill,
    state,
    tasks: [
      {
        lang: "en",
        statement: [
          { text: "Seven sweets are shared by two children. How many are left over?" },
          { picture: ready ? picture(288, 90) : null, alt: "Seven sweets", width: 288, height: 90 },
        ],
      },
      {
        lang: "en",
        statement: [
          { text: "Share nine coins between four friends." },
          { picture: ready ? picture(40, 40) : null, alt: "Nine coins" },
        ],
      },
      { lang: "en", statement: [{ text: "Share ten apples among three baskets." }] },
    ],
  };
}

/** The card's sheet of examples, if it has one. */
export const sheet = () => shadow().querySelector<HTMLElement>(".examples");
