// The package's entry point ".": importing it registers <novatrail-skill-map>, the element app
// draws a module's skill map with. Data comes in by properties, the view, the
// language and the level of headings by attributes, and the choice of a skill goes out by the
// event skillchoose, a card opened by skillopen, after which the consumer gives that skill's
// example tasks by the property examples; there are no methods. The map keeps nothing of a learner's beyond its memory
// while it is on the page.

import type { GetSkillMapResponse } from "@altnovatrail/contracts/novatrail/api/v1/progress_pb.js";
import type { Manifest, SkillGraph } from "@altnovatrail/spec/formatv0/open";
import { headingLevel, type View, viewOf } from "../core/attributes.js";
import { styles } from "./styles.js";
import { MapTree } from "./tree.js";
import { wordsFor } from "./words.js";

/** The element's name. */
export const TAG = "novatrail-skill-map";

/** The view of the map, by the attribute `view`: the learner's or the adult's. */
export type SkillMapView = View;

/** What skillchoose carries: the full ID of the skill the learner chose, for ChooseNext. */
export interface SkillChoose {
  /** The module's ID, `skill` and the skill's ID in the module, joined by `/`. */
  readonly skill: string;
}

/** The event the map sends when the learner chooses a skill to practise. */
export type SkillChooseEvent = CustomEvent<SkillChoose>;

/** What skillopen carries: the full ID of the skill whose card opened. */
export interface SkillOpen {
  /** The module's ID, `skill` and the skill's ID in the module, joined by `/`. */
  readonly skill: string;
}

/**
 * The event the map sends when a tile or a chip opens the card of a skill of the module: the
 * consumer may then give the skill's examples. An anchor skill's card sends none.
 */
export type SkillOpenEvent = CustomEvent<SkillOpen>;

/** A part of an example's statement: a paragraph, or a picture. */
export type ExamplePart =
  | {
      /** A paragraph, as plain text. */
      readonly text: string;
    }
  | {
      /**
       * The address the consumer made for the picture, which an img loads; null where it could not
       * load it, and the picture's alt stands in its place.
       */
      readonly picture: string | null;
      /** What the picture shows, in words; empty for one that only decorates. */
      readonly alt: string;
      /** The size the picture is shown at, in CSS px, narrower where the sheet is. */
      readonly width?: number;
      readonly height?: number;
    };

/** One example task of a skill: its statement alone, with no answer, in its language. */
export interface ExampleTask {
  readonly statement: readonly ExamplePart[];
  /** The language of the statement, the module's explanation language. */
  readonly lang: string;
}

/** The examples of the skill whose card is open, as the consumer gives them after skillopen. */
export interface SkillExamples {
  /** The skill's full ID, as skillopen gave it: examples of another skill are not drawn. */
  readonly skill: string;
  /**
   * `loading` while the pictures load, each one's place a skeleton of its size, and `ready`
   * once they are in.
   */
  readonly state: "loading" | "ready";
  /** The examples in the order the card flips them; none draws no sheet. */
  readonly tasks: readonly ExampleTask[];
}

/** The skill map of one module: its skills in tiers, with the learner model's state over them. */
export class NovatrailSkillMap extends HTMLElement {
  static readonly observedAttributes = ["view", "lang", "heading-level"];

  #graph: SkillGraph | null = null;
  #tiers: Readonly<Record<string, number>> | null = null;
  #manifest: Manifest | null = null;
  #skillMap: GetSkillMapResponse | null = null;
  #examples: SkillExamples | null = null;
  #scheduled = false;
  readonly #tree: MapTree;

  constructor() {
    super();
    // A property a page set before the package registered the element is an own property of it,
    // which hides the accessor: it is taken out and assigned again, through the accessor.
    const own = this as unknown as Record<string, unknown>;
    const early: [string, unknown][] = [];
    for (const name of ["graph", "tiers", "manifest", "skillMap", "examples"]) {
      if (Object.hasOwn(this, name)) {
        early.push([name, own[name]]);
        delete own[name];
      }
    }
    const root = this.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [styles()];
    const send = (type: "skillchoose" | "skillopen", skill: string) => {
      this.dispatchEvent(
        new CustomEvent<SkillChoose | SkillOpen>(type, {
          bubbles: true,
          composed: true,
          detail: Object.freeze({ skill }),
        }),
      );
    };
    this.#tree = new MapTree(
      root,
      (skill) => send("skillchoose", skill),
      (skill) => send("skillopen", skill),
    );
    for (const [name, value] of early) Reflect.set(this, name, value);
  }

  /** The open view of the module's skill graph, as GetSkillGraph gives it. */
  get graph(): SkillGraph | null {
    return this.#graph;
  }
  set graph(graph: SkillGraph | null) {
    this.#graph = graph;
    this.#schedule();
  }

  /** The tiers of the graph's skills, `skill_tiers` of GetSkillGraph, by the skill's local ID. */
  get tiers(): Readonly<Record<string, number>> | null {
    return this.#tiers;
  }
  set tiers(tiers: Readonly<Record<string, number>> | null) {
    this.#tiers = tiers;
    this.#schedule();
  }

  /** The open view of the module's manifest: its ID, explanation language and bands. */
  get manifest(): Manifest | null {
    return this.#manifest;
  }
  set manifest(manifest: Manifest | null) {
    this.#manifest = manifest;
    this.#schedule();
  }

  /** The answer of GetSkillMap, or null for a map without state. */
  get skillMap(): GetSkillMapResponse | null {
    return this.#skillMap;
  }
  set skillMap(skillMap: GetSkillMapResponse | null) {
    this.#skillMap = skillMap;
    this.#schedule();
  }

  /** The examples of the skill whose card is open, or null for none. */
  get examples(): SkillExamples | null {
    return this.#examples;
  }
  set examples(examples: SkillExamples | null) {
    this.#examples = examples;
    this.#schedule();
  }

  connectedCallback(): void {
    this.#tree.connect();
  }

  disconnectedCallback(): void {
    this.#tree.disconnect();
  }

  attributeChangedCallback(): void {
    this.#schedule();
  }

  /**
   * Updates the map once for whatever one task assigned, after it: app assigns the graph, the
   * tiers, the manifest and the state one after another, and the map follows them in place.
   */
  #schedule(): void {
    if (this.#scheduled) return;
    this.#scheduled = true;
    queueMicrotask(() => {
      this.#scheduled = false;
      this.#render();
    });
  }

  #render(): void {
    const graph = this.#graph;
    const tiers = this.#tiers;
    const manifest = this.#manifest;
    this.#tree.render(
      graph === null || tiers === null || manifest === null
        ? null
        : {
            graph,
            tiers,
            manifest,
            skillMap: this.#skillMap,
            examples: this.#examples,
            view: viewOf(this.getAttribute("view")),
            headingLevel: headingLevel(this.getAttribute("heading-level")),
            now: new Date(),
            words: wordsFor(this.getAttribute("lang")),
          },
    );
  }
}

// A second copy of this module, from a second copy of the package, finds the name taken and
// leaves the first registration in place, rather than throwing when the page imports it. It says
// so, though: elements of the page are then built by the other copy, of whatever version it is.
// A module runs once, so the name taken is never this copy's own class.
if (customElements.get(TAG) === undefined) {
  customElements.define(TAG, NovatrailSkillMap);
} else {
  console.warn(
    `<${TAG}> is already registered by another copy of @altnovatrail/skill-map; this copy's element is not used`,
  );
}

declare global {
  interface HTMLElementTagNameMap {
    [TAG]: NovatrailSkillMap;
  }
  // The event bubbles and leaves the shadow tree: its type holds on the element, on its ancestors
  // and on the document alike.
  interface GlobalEventHandlersEventMap {
    skillchoose: SkillChooseEvent;
    skillopen: SkillOpenEvent;
  }
}
