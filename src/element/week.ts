// The package's entry point ./week: importing it registers <novatrail-skill-week>, the map of a
// week of the cognitive map's history — a row per area, its count that week and its cells in their
// state of that week, those mastered in it ringed. Data comes in by properties and the language by
// an attribute; a row pressed goes out by the event areaselect, which the consumer takes as the
// area its chart shows; there are no methods. It draws nothing until it has the week and the graph
// of each of its modules: the skeleton while they load, the week bar, the chart and their play are
// the consumer's. It keeps nothing of a learner's beyond its memory while it is on the page.

import type { HistoryWeek } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type { MosaicModule } from "../core/mosaic.js";
import { weekMap } from "../core/week.js";
import { weekStyles } from "./week-styles.js";
import { WeekTree } from "./week-tree.js";
import { wordsFor } from "./words.js";

export type { MosaicModule };

/** The element's name. */
export const WEEK_TAG = "novatrail-skill-week";

/** What areaselect carries: the area whose row was pressed. */
export interface AreaSelect {
  /** Its code of the closed list of areas, or the code its package names when the list has none. */
  readonly area: string;
}

/** The event the map of a week sends when the learner presses an area's row. */
export type AreaSelectEvent = CustomEvent<AreaSelect>;

/** The properties set before the element was registered, which hide its accessors. */
const PROPERTIES = ["modules", "week", "previousWeek", "goal", "area"] as const;

/** The map of a week of the history of a cognitive map: a row per area, as it stood that week. */
export class NovatrailSkillWeek extends HTMLElement {
  static readonly observedAttributes = ["lang"];

  #modules: readonly MosaicModule[] = [];
  #week: HistoryWeek | null = null;
  #previousWeek: HistoryWeek | null = null;
  #goal: string | null = null;
  #area: string | null = null;
  #scheduled = false;
  #drawn = false;
  readonly #tree: WeekTree;

  constructor() {
    super();
    const own = this as unknown as Record<string, unknown>;
    const early: [string, unknown][] = [];
    for (const name of PROPERTIES) {
      if (Object.hasOwn(this, name)) {
        early.push([name, own[name]]);
        delete own[name];
      }
    }
    const root = this.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [weekStyles()];
    this.#tree = new WeekTree(root, (area) => {
      this.#area = area;
      this.#schedule();
      this.dispatchEvent(
        new CustomEvent<AreaSelect>("areaselect", {
          bubbles: true,
          composed: true,
          detail: Object.freeze({ area }),
        }),
      );
    });
    for (const [name, value] of early) Reflect.set(this, name, value);
  }

  /**
   * The modules of the map, as the mosaic takes them: each with the open views of its manifest and
   * skill graph, and `skill_tiers` and `skill_areas` of GetSkillGraph.
   */
  get modules(): readonly MosaicModule[] {
    return this.#modules;
  }
  set modules(modules: readonly MosaicModule[]) {
    this.#modules = modules ?? [];
    this.#schedule();
  }

  /** The week of GetMapHistory to draw, or null while there is none. */
  get week(): HistoryWeek | null {
    return this.#week;
  }
  set week(week: HistoryWeek | null) {
    this.#week = week ?? null;
    this.#schedule();
  }

  /**
   * The week before it in the same answer, by which the cells mastered in the week are ringed; null
   * for the answer's first week, which rings none.
   */
  get previousWeek(): HistoryWeek | null {
    return this.#previousWeek;
  }
  set previousWeek(previousWeek: HistoryWeek | null) {
    this.#previousWeek = previousWeek ?? null;
    this.#schedule();
  }

  /**
   * The code of the area of the goal for the tutor, the goal's one item, or null with no goal: its
   * row has a star in place of its initial. Anything but a code, an empty one too, is no goal.
   */
  get goal(): string | null {
    return this.#goal;
  }
  set goal(goal: string | null) {
    this.#goal = typeof goal === "string" && goal !== "" ? goal : null;
    this.#schedule();
  }

  /**
   * The code of the area whose row is pressed, or null. The learner's press sets it too; an
   * assignment sends no event.
   */
  get area(): string | null {
    return this.#area;
  }
  set area(area: string | null) {
    this.#area = area ?? null;
    this.#schedule();
  }

  attributeChangedCallback(): void {
    this.#schedule();
  }

  /** Updates the map once for whatever one task assigned, after it. */
  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      this.#render();
    });
  }

  #render(): void {
    const week = this.#week;
    if (week === null) {
      this.#drawn = false;
      this.#tree.render(null);
      return;
    }
    // Until every module of the week has its graph, the map would grow as each came: it waits,
    // keeping what it drew, so that a module connected later does not blank the drawn map.
    const ids = new Set(this.#modules.map((module) => module.manifest.id));
    if (!week.modules.every((states) => ids.has(states.moduleId))) {
      if (!this.#drawn) this.#tree.render(null);
      return;
    }
    this.#drawn = true;
    this.#tree.render({
      week: weekMap(this.#modules, week, this.#previousWeek, new Date()),
      goal: this.#goal,
      area: this.#area,
      words: wordsFor(this.getAttribute("lang")),
    });
  }
}

// A second copy of the package finds the name taken and leaves the first registration in place,
// saying so: the page's elements are then built by the other copy.
if (customElements.get(WEEK_TAG) === undefined) {
  customElements.define(WEEK_TAG, NovatrailSkillWeek);
} else {
  console.warn(
    `<${WEEK_TAG}> is already registered by another copy of @altnovatrail/skill-map; this copy's element is not used`,
  );
}

declare global {
  interface HTMLElementTagNameMap {
    [WEEK_TAG]: NovatrailSkillWeek;
  }
  interface GlobalEventHandlersEventMap {
    areaselect: AreaSelectEvent;
  }
}
