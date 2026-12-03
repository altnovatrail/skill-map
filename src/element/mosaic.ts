// The package's entry point ./mosaic: importing it registers <novatrail-skill-mosaic>, the mosaic
// of areas of the cognitive map — every skill of every module of the profile, each a cell in its
// area, with the goal for the tutor marked over them. Data comes in by properties, the language and
// the level of headings and whether the viewer may change the goal by attributes. A cell opens its
// skill's window inside the element: the selection goes out by the event skillselect, the choice to
// practise by skillchoose, as the module map's, and the goal's star by skillgoal, which the
// consumer does; there are no methods. It draws nothing until it has the answer of GetCognitiveMap
// and the graph of each of its modules: the skeleton while they load and the map of a profile with
// no module are the consumer's. It keeps nothing of a learner's beyond its memory while it is on
// the page.

import type { GoalItem } from "@altnovatrail/contracts/novatrail/api/v1/cause_pb.js";
import type { GetCognitiveMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import { goalEditOf, headingLevel } from "../core/attributes.js";
import { type MosaicModule, mosaic } from "../core/mosaic.js";
import type { GoalAction } from "../core/skill-window.js";
import type { SkillChoose, SkillChooseEvent } from "./index.js";
import { mosaicStyles } from "./mosaic-styles.js";
import { MosaicTree } from "./mosaic-tree.js";
import { wordsFor } from "./words.js";

export type { GoalAction, MosaicModule, SkillChoose, SkillChooseEvent };

/** The element's name. */
export const MOSAIC_TAG = "novatrail-skill-mosaic";

/** What skillselect carries: the full ID of the skill whose cell was selected, or null. */
export interface SkillSelect {
  /** The module's ID, `skill` and the skill's ID in the module, joined by `/`; null for none. */
  readonly skill: string | null;
}

/** The event the mosaic sends when the learner selects a cell, or lets it go. */
export type SkillSelectEvent = CustomEvent<SkillSelect>;

/** What skillgoal carries: the skill of the window, and what its goal's button asks for. */
export interface SkillGoal {
  /** The skill's full ID. */
  readonly skill: string;
  /**
   * `add`: the skill as the goal's last item; `remove`: the skill out of the goal; `change`: the
   * goal is full, and its sheet is to open on the skill. Behind the PIN, the PIN comes first.
   */
  readonly action: GoalAction;
}

/** The event the mosaic sends when the goal's button of a skill's window is pressed. */
export type SkillGoalEvent = CustomEvent<SkillGoal>;

/** The properties set before the element was registered, which hide its accessors. */
const PROPERTIES = ["modules", "cognitiveMap", "goal", "selected"] as const;

/** The mosaic of areas of a cognitive map: every skill of the profile's modules, by area. */
export class NovatrailSkillMosaic extends HTMLElement {
  static readonly observedAttributes = ["lang", "heading-level", "goal-edit"];

  #modules: readonly MosaicModule[] = [];
  #cognitiveMap: GetCognitiveMapResponse | null = null;
  #goal: readonly GoalItem[] = [];
  #selected: string | null = null;
  #scheduled = false;
  #drawn = false;
  readonly #tree: MosaicTree;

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
    root.adoptedStyleSheets = [mosaicStyles()];
    const send = <T>(type: string, detail: T) =>
      this.dispatchEvent(
        new CustomEvent<T>(type, { bubbles: true, composed: true, detail: Object.freeze(detail) }),
      );
    this.#tree = new MosaicTree(root, {
      select: (skill) => {
        this.#selected = skill;
        this.#schedule();
        send<SkillSelect>("skillselect", { skill });
      },
      choose: (skill) => send<SkillChoose>("skillchoose", { skill }),
      goal: (skill, action) => send<SkillGoal>("skillgoal", { skill, action }),
    });
    for (const [name, value] of early) Reflect.set(this, name, value);
  }

  /**
   * The modules of the map, each with what app takes by the digest of its current version: the
   * open views of its manifest and skill graph, and `skill_tiers` and `skill_areas` of
   * GetSkillGraph.
   */
  get modules(): readonly MosaicModule[] {
    return this.#modules;
  }
  set modules(modules: readonly MosaicModule[]) {
    this.#modules = modules ?? [];
    this.#schedule();
  }

  /** The answer of GetCognitiveMap, or null while there is none. */
  get cognitiveMap(): GetCognitiveMapResponse | null {
    return this.#cognitiveMap;
  }
  set cognitiveMap(cognitiveMap: GetCognitiveMapResponse | null) {
    this.#cognitiveMap = cognitiveMap ?? null;
    this.#schedule();
  }

  /** The items of the goal for the tutor, as Profile.goal holds them; empty with no goal. */
  get goal(): readonly GoalItem[] {
    return this.#goal;
  }
  set goal(goal: readonly GoalItem[]) {
    this.#goal = goal ?? [];
    this.#schedule();
  }

  /**
   * The full ID of the skill whose cell is selected and whose window is open, or null. The learner's
   * tap sets it too; an assignment sends no event.
   */
  get selected(): string | null {
    return this.#selected;
  }
  set selected(selected: string | null) {
    this.#selected = selected ?? null;
    this.#schedule();
  }

  attributeChangedCallback(): void {
    this.#schedule();
  }

  connectedCallback(): void {
    // The window of the selected skill, closed when the element left the page, opens again.
    this.#schedule();
  }

  disconnectedCallback(): void {
    this.#tree.detach();
  }

  /** Updates the mosaic once for whatever one task assigned, after it. */
  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      this.#render();
    });
  }

  #render(): void {
    const map = this.#cognitiveMap;
    if (map === null) {
      this.#drawn = false;
      this.#tree.render(null);
      return;
    }
    // The first graph of an ID is the one the mosaic draws, so its titles come from it too.
    const byId = new Map<string, MosaicModule>();
    for (const module of this.#modules) {
      if (!byId.has(module.manifest.id)) byId.set(module.manifest.id, module);
    }
    // Until every module of the answer has its graph, the mosaic would grow as each came: it waits,
    // keeping what it drew, so that a module connected later does not blank the drawn mosaic.
    if (!map.modules.every((states) => byId.has(states.moduleId))) {
      if (!this.#drawn) this.#tree.render(null);
      return;
    }
    this.#drawn = true;
    const drawn = mosaic(this.#modules, map, this.#goal, new Date());
    const titles = new Map<string, { title: string; lang: string }>();
    const moduleTitles = new Map<string, { title: string; lang: string }>();
    for (const [id, module] of byId) {
      moduleTitles.set(id, {
        title: module.manifest.title ?? id,
        lang: module.manifest.languages.explanation ?? "",
      });
    }
    for (const cell of drawn.cells.values()) {
      const module = byId.get(cell.module);
      titles.set(cell.skill, {
        title: module?.graph.skills[cell.id]?.title ?? cell.id,
        lang: module?.manifest.languages.explanation ?? "",
      });
    }
    const selected =
      this.#selected !== null && drawn.cells.has(this.#selected) ? this.#selected : null;
    this.#tree.render({
      mosaic: drawn,
      titles,
      modules: moduleTitles,
      selected,
      goalItems: this.#goal.length,
      edit: goalEditOf(this.getAttribute("goal-edit")),
      headingLevel: headingLevel(this.getAttribute("heading-level"), 2),
      words: wordsFor(this.getAttribute("lang")),
    });
  }
}

// A second copy of the package finds the name taken and leaves the first registration in place,
// saying so: the page's elements are then built by the other copy.
if (customElements.get(MOSAIC_TAG) === undefined) {
  customElements.define(MOSAIC_TAG, NovatrailSkillMosaic);
} else {
  console.warn(
    `<${MOSAIC_TAG}> is already registered by another copy of @altnovatrail/skill-map; this copy's element is not used`,
  );
}

declare global {
  interface HTMLElementTagNameMap {
    [MOSAIC_TAG]: NovatrailSkillMosaic;
  }
  interface GlobalEventHandlersEventMap {
    skillselect: SkillSelectEvent;
    skillgoal: SkillGoalEvent;
  }
}
