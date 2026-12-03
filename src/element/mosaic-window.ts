// A skill's window in the mosaic: a modal <dialog> in the element's shadow root, opened by the
// selected cell and named by the skill's title. From 600 CSS px wide it hangs over the other column
// of areas, or under its card in one column, where placeWindow of the core puts it; below 600 it
// is a sheet from the bottom over the dimmed page — the same threshold as app's pop-overs, so that
// one screen has one rule. Modal, it keeps the focus inside while it is open: Escape, a tap outside
// it and Close let the skill go, and the focus goes back to the skill's cell. Its links and steps
// select their skills, which opens their windows in its place; its practice and its star only tell
// the consumer, which does them and may set the selection to null to close it.

import type { Mosaic, MosaicCell } from "../core/mosaic.js";
import {
  type GoalAction,
  type GoalEdit,
  type Placing,
  placeWindow,
  SHEET_BELOW,
  type SkillWindow,
} from "../core/skill-window.js";
import { ANCHOR_TITLES } from "./anchor-titles.js";
import { CROSS, cellIcon, glyph, HOURGLASS, LOCK_GLYPH, STAR } from "./cell-icons.js";
import { formatsOf, formOf, type Words } from "./words.js";

/** A title and the language it is in. */
export interface Titled {
  readonly title: string;
  readonly lang: string;
}

/** What a window is drawn from. */
export interface WindowData {
  readonly window: SkillWindow;
  readonly mosaic: Mosaic;
  /** The title of each skill, by its full ID. */
  readonly titles: ReadonlyMap<string, Titled>;
  /** The title of each module, by its ID. */
  readonly modules: ReadonlyMap<string, Titled>;
  /** The title of the skill's area in the element's language. */
  readonly area: string;
  readonly words: Words;
  /** The level of the window's title. */
  readonly headingLevel: number;
  readonly edit: GoalEdit;
}

/** What the window asks of the element. */
export interface WindowActions {
  /** Select a skill, opening its window, or none, closing it. */
  readonly select: (skill: string | null) => void;
  /** The learner chose to practise a skill. */
  readonly choose: (skill: string) => void;
  /** The goal's button of a skill was pressed. */
  readonly goal: (skill: string, action: GoalAction) => void;
}

/** Where the window is placed from: its skill's card and the grid of areas. */
export interface Anchor {
  readonly card: HTMLElement;
  readonly areas: HTMLElement;
}

/** What a button of the window does, by its data-act. */
type Act = "close" | "choose" | "goal" | "select";

/** The window of one element's mosaic. */
export class MosaicWindow {
  readonly #dialog: HTMLDialogElement;
  readonly #body: HTMLDivElement;
  /** The skill each step and link selects. */
  readonly #skillOf = new WeakMap<Element, string>();
  /** The skill shown, or null while closed. */
  #shown: string | null = null;
  #goalAction: GoalAction | null = null;
  #anchor: Anchor | null = null;
  #pressed = false;
  readonly #place = () => this.#placed();

  constructor(root: ShadowRoot, actions: WindowActions) {
    this.#dialog = document.createElement("dialog");
    this.#dialog.className = "pop";
    this.#dialog.setAttribute("aria-labelledby", "pop-title");
    this.#body = document.createElement("div");
    this.#body.className = "pop-body";
    this.#body.tabIndex = -1;
    this.#dialog.append(this.#body);
    root.append(this.#dialog);

    // Escape is the dialog's cancel: the element lets the skill go, and the window closes with it.
    this.#dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      actions.select(null);
    });
    // A browser may close a modal dialog on a second Escape whatever its cancel says. The event
    // comes later than the close: one the window made itself, or one it has opened again since,
    // lets nothing go.
    this.#dialog.addEventListener("close", () => {
      if (this.#shown !== null && !this.#dialog.open) actions.select(null);
    });
    // A tap outside is a press and a release both outside the dialog's box, on its backdrop: not a
    // drag from inside that ends outside.
    const beyond = (event: MouseEvent) => {
      const box = this.#dialog.getBoundingClientRect();
      return (
        event.target === this.#dialog &&
        (event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom)
      );
    };
    this.#dialog.addEventListener("pointerdown", (event) => {
      this.#pressed = beyond(event);
    });
    this.#dialog.addEventListener("click", (event) => {
      const outside = this.#pressed && beyond(event);
      this.#pressed = false;
      if (outside) {
        actions.select(null);
        return;
      }
      const button = (event.target as Element).closest("button");
      if (button === null || this.#shown === null) return;
      const act = button.dataset.act as Act | undefined;
      if (act === "close") actions.select(null);
      else if (act === "choose") actions.choose(this.#shown);
      else if (act === "goal" && this.#goalAction !== null) {
        actions.goal(this.#shown, this.#goalAction);
      } else if (act === "select") {
        const skill = this.#skillOf.get(button);
        if (skill !== undefined) actions.select(skill);
      }
    });
  }

  /**
   * Shows a skill's window, placed by its card, or closes the window, giving the focus to the cell
   * given. A new skill takes the focus to the window's top; the same skill drawn again keeps it
   * where it was, or at the top when that is gone. While the mosaic is not shown — its card has no
   * box — the window waits closed for a later update: modal and unseen, it would leave the whole
   * page inert.
   */
  render(data: WindowData | null, anchor: Anchor | null, back: HTMLElement | null): void {
    if (data === null || anchor === null) {
      this.#close(back);
      return;
    }
    if (!this.#dialog.isConnected || anchor.card.getClientRects().length === 0) {
      this.#close(null);
      return;
    }
    const skill = data.window.cell.skill;
    const same = this.#shown === skill;
    const active = this.#activeKey();
    this.#shown = skill;
    this.#goalAction = data.window.goal?.action ?? null;
    this.#anchor = anchor;
    this.#draw(data);

    let opened = false;
    if (!this.#dialog.matches(":modal")) {
      if (this.#dialog.open) this.#dialog.close();
      this.#dialog.showModal();
      window.addEventListener("resize", this.#place);
      window.addEventListener("scroll", this.#place, true);
      opened = true;
    }
    this.#placed();
    const again = same && !opened && active !== null ? this.#byKey(active) : null;
    if (again !== null) again.focus({ preventScroll: true });
    else if (!same || opened || active !== null) {
      this.#body.focus({ preventScroll: true });
      this.#dialog.scrollTop = 0;
    }
  }

  /** Closes the window as the element leaves the page, its selection kept for its return. */
  detach(): void {
    this.#close(null);
  }

  #close(back: HTMLElement | null): void {
    const was = this.#shown !== null;
    this.#shown = null;
    this.#goalAction = null;
    this.#anchor = null;
    window.removeEventListener("resize", this.#place);
    window.removeEventListener("scroll", this.#place, true);
    if (this.#dialog.open) this.#dialog.close();
    this.#body.replaceChildren();
    if (was && back?.isConnected === true) back.focus();
  }

  /** The key of the window's node the focus is on, or null. */
  #activeKey(): string | null {
    const root = this.#dialog.getRootNode();
    const active = root instanceof ShadowRoot ? root.activeElement : null;
    return active instanceof HTMLElement && this.#body.contains(active)
      ? (active.dataset.key ?? null)
      : null;
  }

  #byKey(key: string): HTMLElement | null {
    return (
      [...this.#body.querySelectorAll<HTMLElement>("[data-key]")].find(
        (node) => node.dataset.key === key,
      ) ?? null
    );
  }

  /** Places the window by its card, or makes it a sheet from the bottom where the page is narrow. */
  #placed(): void {
    const anchor = this.#anchor;
    if (anchor === null || !this.#dialog.open) return;
    const view = {
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
    };
    const sheet = view.width < SHEET_BELOW;
    this.#dialog.toggleAttribute("data-sheet", sheet);
    const box = (element: Element) => element.getBoundingClientRect();
    const card = box(anchor.card);
    this.#dialog.style.setProperty("--fit", `${card.width}px`);
    const placing: Placing = {
      view,
      areas: box(anchor.areas),
      card,
      width: this.#dialog.offsetWidth,
      height: this.#dialog.offsetHeight,
      twoColumns: getComputedStyle(anchor.areas).gridTemplateColumns.trim().split(/\s+/).length > 1,
      lastRow: ![...anchor.areas.children].some((other) => box(other).top > card.top + 1),
    };
    const at = placeWindow(placing);
    if (at === null) {
      this.#dialog.style.removeProperty("--left");
      this.#dialog.style.removeProperty("--top");
    } else {
      this.#dialog.style.setProperty("--left", `${at.left}px`);
      this.#dialog.style.setProperty("--top", `${at.top}px`);
    }
  }

  /** The window's content, anew. */
  #draw(data: WindowData): void {
    const { window: shown, words } = data;
    const w = words.mosaic.window;
    const { cell } = shown;
    const parts: Node[] = [];

    // The head: where it stands, its title and Close.
    const head = this.#node("div", "pop-head");
    const titles = this.#node("div", "pop-words");
    const where = this.#node("p", "pop-where");
    const module = data.modules.get(cell.module);
    where.append(
      ...fill(w.where, {
        area: data.area,
        module: this.#text("span", module?.title ?? cell.module, module?.lang, words.lang),
      }),
    );
    const title = this.#text(
      `h${data.headingLevel}`,
      this.#title(data, cell.skill).title,
      this.#title(data, cell.skill).lang,
      words.lang,
    );
    title.className = "pop-title";
    title.id = "pop-title";
    titles.append(where, title);
    const close = this.#button("x tip", "close", "close");
    close.setAttribute("aria-label", words.close);
    close.dataset.tip = words.close;
    const disc = this.#node("span", "x-disc");
    disc.append(glyph(CROSS, "stroke"));
    close.append(disc);
    head.append(titles, close);
    parts.push(head);

    // The tags: its state, and its item of the goal.
    const tags = this.#node("div", "tags");
    const state = this.#node("span", "tag");
    state.append(this.#square(cell.shown, "tag-sq"), stateWord(cell, words));
    tags.append(state);
    if (cell.goal !== null) {
      const goal = this.#node("span", "tag tag-goal");
      goal.append(glyph(STAR, "fill"), words.mosaic.goalArea.replace("{item}", String(cell.goal)));
      tags.append(goal);
    }
    parts.push(tags);

    // Across the modules: the anchor skills it teaches, and the other skills that teach them.
    if (shown.teaches.length > 0) {
      parts.push(this.#paragraph(w.anchorNote, "note"));
      const others = [...new Set(shown.teaches.flatMap((anchor) => anchor.taughtBy))];
      if (others.length > 0) {
        parts.push(this.#sub(w.alsoTaught, this.#links(others, data, "also")));
      }
    }
    if (shown.areaGoal !== null) {
      parts.push(
        this.#paragraph(
          w.areaNote.replace("{item}", String(shown.areaGoal)).replace("{area}", data.area),
          "note note-goal",
        ),
      );
    }
    if (cell.shown === "none") parts.push(this.#paragraph(w.notAssessed, "note"));

    // The path to it, or what it builds on; then what it opens.
    if (shown.path.length > 0) {
      const count = formOf(w.firstMaster, shown.path.length, formatsOf(words)).replace(
        "{count}",
        formatsOf(words).number.format(shown.path.length),
      );
      const steps = this.#node("ol", "steps");
      shown.path.forEach((skill, index) => {
        const step = data.mosaic.cells.get(skill);
        if (step === undefined) return;
        const button = this.#button("step", "select", `step:${skill}`);
        this.#skillOf.set(button, skill);
        const number = this.#node("span", "step-i");
        number.textContent = formatsOf(words).number.format(index + 1);
        number.setAttribute("aria-hidden", "true");
        const own = this.#title(data, skill);
        const name = this.#text("span", own.title, own.lang, words.lang);
        name.className = "step-n";
        const word = this.#node("span", "step-w");
        word.append(this.#hidden(words.separator), stateWord(step, words));
        button.append(number, name, this.#swatch(step.shown), word);
        const item = this.#node("li", "");
        item.append(button);
        steps.append(item);
      });
      parts.push(this.#sub(count, steps));
    } else {
      const before = [
        ...shown.buildsOn,
        ...shown.anchorsBefore.flatMap((anchor) => anchor.taughtBy),
      ].filter((skill, index, all) => all.indexOf(skill) === index);
      const links = this.#links(before, data, "pre");
      for (const anchor of shown.anchorsBefore) {
        if (anchor.taughtBy.length === 0) links.append(this.#anchorChip(anchor.id, words));
      }
      if (links.childElementCount === 0) links.append(this.#paragraph(w.startHere, "quiet"));
      parts.push(this.#sub(words.buildsOn, links));
    }
    const opens = this.#links(shown.opens, data, "post");
    if (opens.childElementCount === 0) opens.append(this.#paragraph(w.top, "quiet"));
    parts.push(this.#sub(words.opens, opens));

    // The actions: the practice, or why there is none; then the goal's star.
    const acts = this.#node("div", "acts");
    if (shown.practice === null) {
      const why = this.#node("p", "why");
      why.append(glyph(HOURGLASS, "stroke"), words.noTasks);
      acts.append(why);
    } else {
      const go = this.#button("go", "choose", "choose");
      go.textContent = w.practice[shown.practice];
      go.disabled = shown.practice === "locked";
      acts.append(go);
    }
    if (shown.goal !== null) {
      const { action, primary } = shown.goal;
      const goal = this.#button(`go goal-go${primary ? " prim" : ""}`, "goal", "goal");
      const pin = data.edit === "pin";
      if (pin) {
        goal.classList.add("lockb");
        const lock = glyph(LOCK_GLYPH, "stroke");
        lock.classList.add("lock");
        goal.append(lock);
        goal.setAttribute("aria-label", w.behindPin.replace("{action}", w.goal[action]));
      }
      if (pin || action === "change") goal.setAttribute("aria-haspopup", "dialog");
      if (action !== "change") {
        const star = glyph(STAR, "fill");
        star.classList.add("star-i");
        goal.append(star);
      }
      goal.append(w.goal[action]);
      acts.append(goal);
    }
    parts.push(acts);

    this.#body.lang = words.lang;
    this.#body.replaceChildren(...parts);
  }

  /** The title of a skill, by its full ID. */
  #title(data: WindowData, skill: string): Titled {
    return data.titles.get(skill) ?? { title: skill, lang: "" };
  }

  /** A section with its title over what it holds. */
  #sub(title: string, content: Node): HTMLElement {
    const sub = this.#node("div", "sub");
    sub.append(this.#paragraph(title, "sub-title"), content);
    return sub;
  }

  /**
   * Links to skills, each its swatch and title, and the module's title for one of another module;
   * its name says its state too.
   */
  #links(skills: readonly string[], data: WindowData, group: string): HTMLElement {
    const links = this.#node("div", "links");
    const own = data.window.cell.module;
    for (const skill of skills) {
      const cell = data.mosaic.cells.get(skill);
      if (cell === undefined) continue;
      const button = this.#button("link", "select", `${group}:${skill}`);
      this.#skillOf.set(button, skill);
      const chip = this.#node("span", "chip");
      const titled = this.#title(data, skill);
      chip.append(
        this.#swatch(cell.shown),
        this.#text("span", titled.title, titled.lang, data.words.lang),
      );
      if (cell.module !== own) {
        const module = data.modules.get(cell.module);
        const from = this.#node("span", "from");
        from.append(
          data.words.mosaic.between,
          this.#text("span", module?.title ?? cell.module, module?.lang, data.words.lang),
        );
        chip.append(from);
      }
      chip.append(this.#hidden(data.words.separator + stateWord(cell, data.words)));
      button.append(chip);
      links.append(button);
    }
    return links;
  }

  /** An anchor skill no skill of the map teaches: its diamond and title, and no link. */
  #anchorChip(id: string, words: Words): HTMLElement {
    const chip = this.#node("span", "chip anchor-chip");
    const diamond = this.#node("span", "diamond-i");
    diamond.setAttribute("aria-hidden", "true");
    chip.append(
      diamond,
      this.#text("span", ANCHOR_TITLES[id] ?? id, "en", words.lang),
      this.#hidden(words.separator + words.mosaic.window.anchor),
    );
    return chip;
  }

  /** A state's square with its icon, as on its cell. */
  #square(shown: MosaicCell["shown"], className: string): HTMLElement {
    const square = this.#node("span", className);
    square.dataset.state = shown;
    square.setAttribute("aria-hidden", "true");
    const icon = cellIcon(shown);
    if (icon !== null) square.append(icon);
    return square;
  }

  /** A state's small swatch, without its icon. */
  #swatch(shown: MosaicCell["shown"]): HTMLElement {
    const swatch = this.#node("span", "sw");
    swatch.dataset.state = shown;
    swatch.setAttribute("aria-hidden", "true");
    return swatch;
  }

  #button(className: string, act: Act, key: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.act = act;
    button.dataset.key = key;
    return button;
  }

  #paragraph(text: string, className: string): HTMLParagraphElement {
    const paragraph = this.#node("p", className);
    paragraph.textContent = text;
    return paragraph;
  }

  /** Words read out but not shown. */
  #hidden(text: string): HTMLSpanElement {
    const span = this.#node("span", "sr");
    span.textContent = text;
    return span;
  }

  /** A node of text, with its language where it differs from the window's. */
  #text(tag: string, text: string, lang: string | undefined, own: string): HTMLElement {
    const node = document.createElement(tag);
    node.textContent = text;
    if (lang !== undefined && lang !== "" && lang !== own) node.lang = lang;
    return node;
  }

  #node<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className !== "") node.className = className;
    return node;
  }
}

/** The word of a cell's state or mark. */
function stateWord(cell: MosaicCell, words: Words): string {
  return cell.shown === "rubric" || cell.shown === "none"
    ? words.marks[cell.shown]
    : words.states[cell.shown];
}

/** A phrase with its named places filled with text or nodes, in the order the phrase gives. */
function fill(phrase: string, values: Readonly<Record<string, string | Node>>): (string | Node)[] {
  return phrase
    .split(/(\{[a-z]+\})/)
    .filter((part) => part !== "")
    .map((part) => {
      const name = /^\{([a-z]+)\}$/.exec(part)?.[1];
      return name !== undefined && Object.hasOwn(values, name) ? (values[name] ?? part) : part;
    });
}
