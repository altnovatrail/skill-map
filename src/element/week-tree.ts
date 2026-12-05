// The tree of the map of a week in the element's shadow root: a list with a row per area, each a
// toggle button — pressed for the area the consumer chose — named by its words: "The goal" for the
// goal's area, its title and its count that week, and holding its cells in their state of that
// week, those mastered in it ringed. The cells are hidden from the tree of accessibility: the
// row's count says what they show, and the consumer names what the week gave beside the map. On
// new data the tree is updated in place, by the area's code and the skill's full ID, so that the
// focus stays where it was and a cell's colour can follow the week.

import { initials } from "../core/mosaic.js";
import type { WeekMap } from "../core/week.js";
import { cellIcon } from "./cell-icons.js";
import { areaTitle, place } from "./mosaic-tree.js";
import { formatsOf, type Words } from "./words.js";

/** What the tree is drawn from. */
export interface WeekData {
  readonly week: WeekMap;
  /** The code of the goal's area, or null with no goal. */
  readonly goal: string | null;
  /** The code of the area whose row is pressed, or null. */
  readonly area: string | null;
  readonly words: Words;
}

/** The nodes of a row, kept across updates. */
interface RowNodes {
  readonly item: HTMLLIElement;
  readonly button: HTMLButtonElement;
  readonly initial: HTMLSpanElement;
  /** The separator read out after the goal's star, none after an initial. */
  readonly afterGoal: HTMLSpanElement;
  readonly name: HTMLSpanElement;
  /** The separator read out between the title and the count. */
  readonly afterName: HTMLSpanElement;
  readonly count: HTMLSpanElement;
  readonly cells: HTMLSpanElement;
  readonly cellNodes: Map<string, HTMLSpanElement>;
}

/** The tree of one element's map of a week. */
export class WeekTree {
  readonly #container: HTMLDivElement;
  readonly #rows: HTMLUListElement;
  readonly #rowNodes = new Map<string, RowNodes>();
  readonly #areaOf = new WeakMap<Element, string>();

  constructor(root: ShadowRoot, select: (area: string) => void) {
    this.#container = document.createElement("div");
    this.#container.className = "week";
    this.#rows = document.createElement("ul");
    this.#rows.className = "rows";
    this.#container.append(this.#rows);
    root.append(this.#container);
    this.#rows.addEventListener("click", (event) => {
      const button = (event.target as Element).closest("button");
      const area = button === null ? undefined : this.#areaOf.get(button);
      if (area !== undefined) select(area);
    });
  }

  /** Draws the map of the week, or nothing without its data. */
  render(data: WeekData | null): void {
    if (data === null) {
      this.#rows.replaceChildren();
      this.#rowNodes.clear();
      this.#container.removeAttribute("lang");
      return;
    }
    const { week, words } = data;
    this.#container.lang = words.lang;
    const areas = week.mosaic.areas;
    const titles = areas.map((area) => areaTitle(area.code, words.lang));
    const shortened = initials(titles);
    const gained = new Set(week.gained ?? []);
    const number = formatsOf(words).number;

    const keep = new Set<string>();
    let previous: Element | null = null;
    areas.forEach((area, index) => {
      keep.add(area.code);
      const nodes = this.#row(area.code);
      place(this.#rows, nodes.item, previous);
      previous = nodes.item;

      const title = titles[index] ?? area.code;
      const count = words.mosaic.mastered
        .replace("{mastered}", number.format(area.mastered))
        .replace("{count}", number.format(area.graded));
      nodes.button.setAttribute("aria-pressed", String(data.area === area.code));
      // The name is the row's words, the separators read out and not shown: the goal's star says
      // "The goal", and an initial, which only shortens the title, is not read.
      if (area.code !== data.goal) {
        nodes.initial.className = "ini";
        nodes.initial.textContent = shortened[index] ?? "";
        nodes.initial.removeAttribute("role");
        nodes.initial.removeAttribute("aria-label");
        nodes.initial.setAttribute("aria-hidden", "true");
        nodes.afterGoal.textContent = "";
      } else {
        nodes.initial.className = "ini goal";
        nodes.initial.textContent = "★";
        nodes.initial.removeAttribute("aria-hidden");
        nodes.initial.setAttribute("role", "img");
        nodes.initial.setAttribute("aria-label", words.mosaic.goalArea);
        nodes.afterGoal.textContent = words.separator;
      }
      nodes.name.textContent = title;
      nodes.afterName.textContent = words.separator;
      nodes.count.textContent = count;

      let before: Element | null = null;
      const shown = new Set<string>();
      for (const cell of area.cells) {
        shown.add(cell.skill);
        let square = nodes.cellNodes.get(cell.skill);
        if (square === undefined) {
          square = document.createElement("span");
          square.className = "hc";
          nodes.cellNodes.set(cell.skill, square);
        }
        place(nodes.cells, square, before);
        before = square;
        square.classList.toggle("ring", gained.has(cell.skill));
        if (square.dataset.state !== cell.shown) {
          square.dataset.state = cell.shown;
          const icon = cellIcon(cell.shown);
          square.replaceChildren(...(icon === null ? [] : [icon]));
        }
      }
      for (const [skill, square] of nodes.cellNodes) {
        if (!shown.has(skill)) {
          square.remove();
          nodes.cellNodes.delete(skill);
        }
      }
    });
    for (const [code, nodes] of this.#rowNodes) {
      if (!keep.has(code)) {
        nodes.item.remove();
        this.#rowNodes.delete(code);
      }
    }
  }

  /** The nodes of a row, made the first time its area is drawn. */
  #row(code: string): RowNodes {
    let nodes = this.#rowNodes.get(code);
    if (nodes === undefined) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "row";
      const top = document.createElement("span");
      top.className = "top";
      const initial = document.createElement("span");
      const afterGoal = document.createElement("span");
      afterGoal.className = "sr";
      const words = document.createElement("span");
      words.className = "words";
      const name = document.createElement("span");
      name.className = "name";
      const afterName = document.createElement("span");
      afterName.className = "sr";
      const count = document.createElement("span");
      count.className = "count";
      words.append(name, afterName, count);
      top.append(initial, afterGoal, words);
      const cells = document.createElement("span");
      cells.className = "cells";
      cells.setAttribute("aria-hidden", "true");
      button.append(top, cells);
      item.append(button);
      this.#areaOf.set(button, code);
      nodes = {
        item,
        button,
        initial,
        afterGoal,
        name,
        afterName,
        count,
        cells,
        cellNodes: new Map(),
      };
      this.#rowNodes.set(code, nodes);
    }
    return nodes;
  }
}
