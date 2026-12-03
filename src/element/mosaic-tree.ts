// The tree of the mosaic in the element's shadow root: an area a section — its initial or its number
// in the goal, its heading, the month's gain, its count and the bar of its states — and its skills a
// list of cells, each a button whose name is the skill's title, its state and its marks, which
// opens the skill's window. The tree is the mosaic's text alternative too: area after area, cell
// after cell, in the order on the screen. On new data it is updated in place, by the area's code
// and the skill's full ID, so that the focus stays where it was.

import { AREAS, initials, type Mosaic, type MosaicCell, ringed } from "../core/mosaic.js";
import { type GoalEdit, skillWindow } from "../core/skill-window.js";
import { cellIcon, STAR } from "./cell-icons.js";
import { MosaicWindow, type Titled, type WindowActions } from "./mosaic-window.js";
import { formatsOf, type Words } from "./words.js";

const SVG = "http://www.w3.org/2000/svg";

/** What the tree is drawn from. */
export interface MosaicData {
  readonly mosaic: Mosaic;
  /** The title of each skill, by its full ID, and the language it is in. */
  readonly titles: ReadonlyMap<string, Titled>;
  /** The title of each module, by its ID, and the language it is in. */
  readonly modules: ReadonlyMap<string, Titled>;
  /** The selected skill's full ID, or null: its window is open. */
  readonly selected: string | null;
  /** How many items the goal has. */
  readonly goalItems: number;
  /** Whether the viewer may change the goal. */
  readonly edit: GoalEdit;
  readonly headingLevel: number;
  readonly words: Words;
}

/** The nodes of an area, kept across updates. */
interface AreaNodes {
  readonly section: HTMLElement;
  readonly head: HTMLDivElement;
  readonly initial: HTMLSpanElement;
  heading: HTMLElement;
  readonly gain: HTMLSpanElement;
  readonly count: HTMLSpanElement;
  readonly bar: HTMLDivElement;
  readonly list: HTMLUListElement;
}

/** The nodes of a cell, kept across updates. */
interface CellNodes {
  readonly item: HTMLLIElement;
  readonly button: HTMLButtonElement;
}

/** The tree of one element's mosaic. */
export class MosaicTree {
  readonly #select: (skill: string | null) => void;
  readonly #window: MosaicWindow;
  /** The skill whose window was shown last, whose cell takes the focus back when it closes. */
  #shown: string | null = null;
  readonly #container: HTMLDivElement;
  readonly #areas: HTMLDivElement;
  readonly #areaNodes = new Map<string, AreaNodes>();
  readonly #cellNodes = new Map<string, CellNodes>();
  readonly #skillOf = new WeakMap<Element, string>();

  constructor(root: ShadowRoot, actions: WindowActions) {
    this.#select = actions.select;
    this.#container = document.createElement("div");
    this.#container.className = "mosaic";
    this.#areas = document.createElement("div");
    this.#areas.className = "areas";
    this.#container.append(this.#areas);
    root.append(this.#container);
    this.#window = new MosaicWindow(root, actions);
    this.#container.addEventListener("click", (event) => {
      const button = (event.target as Element).closest("button");
      const skill = button === null ? undefined : this.#skillOf.get(button);
      if (skill !== undefined) this.#select(skill);
    });
  }

  /** Closes the window as the element leaves the page: drawn again, it opens again. */
  detach(): void {
    this.#window.detach();
  }

  /** Draws the mosaic, or nothing without its data. */
  render(data: MosaicData | null): void {
    if (data === null) {
      this.#window.render(null, null, null);
      this.#shown = null;
      this.#areas.replaceChildren();
      this.#areaNodes.clear();
      this.#cellNodes.clear();
      this.#container.removeAttribute("lang");
      return;
    }
    const { mosaic, words } = data;
    this.#container.lang = words.lang;
    const titles = mosaic.areas.map((area) => areaTitle(area.code, words.lang));
    const shortened = initials(titles);
    const ring = ringed(mosaic, data.selected);

    const keepAreas = new Set<string>();
    const keepCells = new Set<string>();
    let previous: Element | null = null;
    mosaic.areas.forEach((area, index) => {
      keepAreas.add(area.code);
      const nodes = this.#area(area.code, data.headingLevel);
      this.#place(this.#areas, nodes.section, previous);
      previous = nodes.section;

      nodes.section.classList.toggle("goal", area.goal !== null);
      nodes.heading.textContent = titles[index] ?? area.code;
      if (area.goal === null) {
        nodes.initial.className = "ini";
        nodes.initial.textContent = shortened[index] ?? "";
        nodes.initial.removeAttribute("role");
        nodes.initial.removeAttribute("aria-label");
        nodes.initial.setAttribute("aria-hidden", "true");
      } else {
        nodes.initial.className = "ini goal";
        nodes.initial.textContent = String(area.goal);
        nodes.initial.removeAttribute("aria-hidden");
        nodes.initial.setAttribute("role", "img");
        nodes.initial.setAttribute(
          "aria-label",
          words.mosaic.goalArea.replace("{item}", String(area.goal)),
        );
      }
      const number = formatsOf(words).number;
      if (area.gain !== null && area.gain > 0) {
        nodes.gain.hidden = false;
        nodes.gain.textContent = words.mosaic.gain.replace("{count}", number.format(area.gain));
      } else {
        nodes.gain.hidden = true;
        nodes.gain.textContent = "";
      }
      const parts = [
        words.mosaic.mastered
          .replace("{mastered}", number.format(area.mastered))
          .replace("{count}", number.format(area.graded)),
      ];
      if (area.byCriteria > 0) {
        parts.push(words.mosaic.byCriteria.replace("{count}", number.format(area.byCriteria)));
      }
      nodes.count.textContent = parts.join(words.mosaic.between);
      this.#bar(nodes.bar, area.bar, area.cells.length);

      let before: Element | null = null;
      area.cells.forEach((cell, at) => {
        keepCells.add(cell.skill);
        const cellNodes = this.#cell(cell.skill);
        this.#place(nodes.list, cellNodes.item, before);
        before = cellNodes.item;
        const prior = area.cells[at - 1];
        cellNodes.item.classList.toggle("next", prior !== undefined && prior.tier !== cell.tier);
        this.#drawCell(cellNodes, cell, ring.has(cell.skill), data);
      });
      const items = new Set(area.cells.map((cell) => this.#cellNodes.get(cell.skill)?.item));
      for (const child of [...nodes.list.children])
        if (!items.has(child as HTMLLIElement)) child.remove();
    });
    for (const [code, nodes] of this.#areaNodes) {
      if (!keepAreas.has(code)) {
        nodes.section.remove();
        this.#areaNodes.delete(code);
      }
    }
    for (const [skill, nodes] of this.#cellNodes) {
      if (!keepCells.has(skill)) {
        nodes.item.remove();
        this.#cellNodes.delete(skill);
      }
    }
    this.#drawWindow(data, titles);
  }

  /** The selected skill's window, or none, the focus going back to the cell of the one it showed. */
  #drawWindow(data: MosaicData, titles: readonly string[]): void {
    const shown =
      data.selected === null
        ? null
        : skillWindow(data.mosaic, data.selected, data.goalItems, data.edit);
    const index =
      shown === null ? -1 : data.mosaic.areas.findIndex((a) => a.code === shown.cell.area);
    const card = shown === null ? undefined : this.#areaNodes.get(shown.cell.area)?.section;
    if (shown === null || card === undefined) {
      const back = this.#shown === null ? null : (this.#cellNodes.get(this.#shown)?.button ?? null);
      this.#shown = null;
      this.#window.render(null, null, back);
      return;
    }
    this.#shown = shown.cell.skill;
    this.#window.render(
      {
        window: shown,
        mosaic: data.mosaic,
        titles: data.titles,
        modules: data.modules,
        area: titles[index] ?? shown.cell.area,
        words: data.words,
        headingLevel: Math.min(data.headingLevel + 1, 6),
        edit: data.edit,
      },
      { card, areas: this.#areas },
      null,
    );
  }

  /** Puts a node right after another, or first, moving it only when it is not there yet. */
  #place(parent: Element, node: Element, after: Element | null): void {
    const want = after === null ? parent.firstElementChild : after.nextElementSibling;
    if (want === node) return;
    // Moving a node takes the focus off it: it is given back.
    const root = node.getRootNode();
    const active = root instanceof ShadowRoot ? root.activeElement : null;
    const had = active instanceof HTMLElement && node.contains(active);
    parent.insertBefore(node, want);
    if (had) active.focus({ preventScroll: true });
  }

  /** The nodes of an area, made the first time it is drawn; its heading follows the level. */
  #area(code: string, level: number): AreaNodes {
    let nodes = this.#areaNodes.get(code);
    if (nodes === undefined) {
      const section = document.createElement("section");
      section.className = "area";
      const head = document.createElement("div");
      head.className = "head";
      const initial = document.createElement("span");
      const heading = document.createElement(`h${level}`);
      heading.className = "name";
      const gain = document.createElement("span");
      gain.className = "gain";
      const count = document.createElement("span");
      count.className = "count";
      head.append(initial, heading, gain, count);
      const bar = document.createElement("div");
      bar.className = "bar";
      bar.setAttribute("aria-hidden", "true");
      const list = document.createElement("ul");
      list.className = "cells";
      section.append(head, bar, list);
      nodes = { section, head, initial, heading, gain, count, bar, list };
      this.#areaNodes.set(code, nodes);
    }
    if (nodes.heading.tagName !== `H${level}`) {
      const heading = document.createElement(`h${level}`);
      heading.className = "name";
      nodes.heading.replaceWith(heading);
      nodes.heading = heading;
    }
    return nodes;
  }

  /** The bar of an area: a part for each state of a cell, as long as its share of the cells. */
  #bar(bar: HTMLDivElement, counts: Mosaic["areas"][number]["bar"], total: number): void {
    const parts = (["mastered", "review", "practising", "ready"] as const)
      .map((state) => [state, counts[state]] as const)
      .filter(([, count]) => count > 0);
    const rest = total - parts.reduce((sum, [, count]) => sum + count, 0);
    const spans = [...parts, ...(rest > 0 ? [["rest", rest] as const] : [])].map(([state, n]) => {
      const span = document.createElement("span");
      span.dataset.state = state;
      span.style.flexGrow = String(n);
      return span;
    });
    bar.replaceChildren(...spans);
  }

  /** The nodes of a cell, made the first time it is drawn. */
  #cell(skill: string): CellNodes {
    let nodes = this.#cellNodes.get(skill);
    if (nodes === undefined) {
      const item = document.createElement("li");
      item.className = "cell";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tap";
      item.append(button);
      this.#skillOf.set(button, skill);
      nodes = { item, button };
      this.#cellNodes.set(skill, nodes);
    }
    return nodes;
  }

  /** A cell's square, its marks and its name. */
  #drawCell(nodes: CellNodes, cell: MosaicCell, onRing: boolean, data: MosaicData): void {
    const { button } = nodes;
    const { words } = data;
    const selected = data.selected === cell.skill;
    button.classList.toggle("ring", onRing);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", String(selected));

    const square = document.createElement("span");
    square.className = "sq";
    square.dataset.state = cell.shown;
    const icon = cellIcon(cell.shown);
    if (icon !== null) square.append(icon);
    if (cell.goal !== null) {
      const star = document.createElement("span");
      star.className = "star";
      star.setAttribute("aria-hidden", "true");
      const svg = document.createElementNS(SVG, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", STAR);
      svg.append(path);
      star.append(svg);
      square.append(star);
    }
    if (cell.anchor) {
      const diamond = document.createElement("span");
      diamond.className = "diamond";
      diamond.setAttribute("aria-hidden", "true");
      square.append(diamond);
    }

    const label = document.createElement("span");
    label.className = "label";
    const own = data.titles.get(cell.skill);
    const title = document.createElement("span");
    title.textContent = own?.title ?? cell.id;
    if (own !== undefined && own.lang !== "" && own.lang !== words.lang) title.lang = own.lang;
    const state =
      cell.shown === "rubric" || cell.shown === "none"
        ? words.marks[cell.shown]
        : words.states[cell.shown];
    const parts: (string | Node)[] = [title, words.separator, state];
    if (cell.anchor) parts.push(words.separator, words.mosaic.anchor);
    if (cell.goal !== null) {
      parts.push(words.separator, words.mosaic.goalSkill.replace("{item}", String(cell.goal)));
    }
    if (onRing) {
      const target = data.selected === null ? null : data.titles.get(data.selected);
      if (target === null || target === undefined) {
        parts.push(words.separator, words.mosaic.onPath);
      } else {
        const [before = "", after = ""] = words.mosaic.neededFor.split("{skill}");
        const name = document.createElement("span");
        name.textContent = target.title;
        if (target.lang !== "" && target.lang !== words.lang) name.lang = target.lang;
        parts.push(words.separator, before, name, after);
      }
    }
    label.append(...parts);
    button.replaceChildren(square, label);
  }
}

/** The title of an area in a language of the interface, from the closed list; else its code. */
export function areaTitle(code: string, lang: string): string {
  const titles = Object.hasOwn(AREAS.areas, code)
    ? (AREAS.areas as Readonly<Record<string, { title: Readonly<Record<string, string>> }>>)[code]
        ?.title
    : undefined;
  return titles?.[lang] ?? titles?.en ?? code;
}
