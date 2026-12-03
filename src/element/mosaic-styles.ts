// The mosaic's styles: one constructed sheet, which the shadow root adopts, as the module map's —
// no <style> and no attribute style, so that a strict CSP lets them through; the share of each
// state in an area's bar is set through the CSSOM.
//
// The look is the cognitive map's of the interface mockup: each area a card, its skills as cells
// in their state's fill and icon, the same as app's cells on a module's card. Every size runs along
// one line from the phone's, at a window 390 CSS px wide, to the iPad's, at 1194, and holds beyond
// them, so nothing jumps as the window narrows; the areas go from two columns to one where the
// mosaic is narrower than two areas of 360 px and their gap, and a skill's window from a pop-over
// to a sheet from the bottom where the window is narrower than 600 CSS px, app's threshold. The
// theme is the module map's three custom properties, read inside the shadow tree: the paper of the
// cards and the window, the ink of their words, and the accent of the goal, the actions and the
// focus. A cell's colours are the package's, and its icon names its state, so that no colour alone
// does. With forced colours the system's colours stand in. Nothing moves.

/** The defaults of the theme, the module map's. */
const paper = "var(--novatrail-skill-map-paper, #fff)";
const ink = "var(--novatrail-skill-map-ink, #1d1d1f)";
const accent = "var(--novatrail-skill-map-accent, #1d4ed8)";

/**
 * A size, in CSS px at the default font size, that is `phone` at a window 390 px wide and `pad` at
 * 1194, on the line between them and held beyond: in rem, so that it grows with the text.
 */
export function line(phone: number, pad: number): string {
  if (phone === pad) return `${phone / 16}rem`;
  const low = Math.min(phone, pad) / 16;
  const high = Math.max(phone, pad) / 16;
  const slope = +((pad - phone) / 804).toFixed(8);
  return `clamp(${low}rem, calc(${phone / 16}rem + ${slope} * (100vw - 24.375rem)), ${high}rem)`;
}

/** Each state's fill, the colour of its icon, and its frame: the mockup's. */
const LOOK: Readonly<Record<string, readonly [string, string, string]>> = {
  mastered: ["#30a14e", "#fff", "none"],
  review: ["#ff9f0a", "#3d2400", "none"],
  practising: ["#0a84ff", "#fff", "none"],
  ready: ["#b9d7ff", "#0a4fa8", "none"],
  locked: ["#e5e5ea", "#636366", "none"],
  "no-tasks": ["#e5e5ea", "#636366", "1.5px solid #aeaeb2"],
  rubric: ["#f7f0fc", "#7a2ea8", "1.5px solid #7a2ea8"],
  none: ["transparent", "#636366", "1px solid #8e8e93"],
};

/** The bar's part of each state: the mockup's, each 3:1 against the card. */
const BAR: Readonly<Record<string, string>> = {
  mastered: "#30a14e",
  review: "#c77700",
  practising: "#0a84ff",
  ready: "#3d8be0",
};

const soft = `color-mix(in srgb, ${ink} 5%, ${paper})`;
const grey = `color-mix(in srgb, ${ink} 70%, ${paper})`;

/**
 * A skill's window: a modal dialog, which hangs where the script places it from 600 CSS px and is a
 * sheet from the bottom below, the page dimmed behind it, by data-sheet, which the script sets as
 * it places it. Not by a media query: WebKit keeps the answer of one in an adopted sheet from
 * before the window was resized. Its parts are the mockup's pop-over's.
 */
const WINDOW = `
dialog.pop {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  border: 0;
  background: ${paper};
  color: ${ink};
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
dialog.pop::backdrop {
  background: transparent;
}
dialog.pop:not([data-sheet]) {
  inset: var(--top, 1rem) auto auto var(--left, 1rem);
  inline-size: min(23.25rem, var(--fit, 23.25rem), calc(100vw - 1rem));
  max-inline-size: none;
  max-block-size: calc(100dvh - 1rem);
  border-radius: 1.125rem;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0, 0, 0, 0.05);
}
dialog.pop[data-sheet] {
  inset: auto 0 0;
  inline-size: auto;
  max-inline-size: none;
  max-block-size: 78dvh;
  border-radius: 1.75rem 1.75rem 0 0;
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.16);
}
dialog.pop[data-sheet]::backdrop {
  background: rgba(0, 0, 0, 0.22);
}
.pop-body {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: ${line(16, 18)} ${line(16, 18)} ${line(28, 18)};
}
.pop-body:focus {
  outline: none;
}
.pop-head {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}
.pop-words {
  flex: 1 1 auto;
  min-width: 0;
}
.pop-where {
  margin: 0;
  color: ${grey};
  font-size: 0.75rem;
  font-weight: 600;
}
.pop-title {
  margin: 0.125rem 0 0;
  font-size: 1.25rem;
  font-weight: 600;
  line-height: 1.625rem;
}
:is(.x, .step, .link, .go) {
  margin: 0;
  border: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
:is(.x, .step, .link, .go):focus-visible {
  outline: 3px solid ${accent};
  outline-offset: 2px;
}
.x {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin: -0.375rem -0.375rem 0 0;
  padding: 0;
  border-radius: 1.375rem;
  background: transparent;
  color: ${grey};
}
.x-disc {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 1rem;
  background: ${soft};
}
.x-disc > svg {
  width: 0.875rem;
  height: 0.875rem;
}
/* A button without words names itself by a tooltip, under it at its right edge: at once on the
   keyboard's focus, and after a pause under a pointer that can hover. */
.tip::after {
  content: attr(data-tip);
  position: absolute;
  z-index: 1;
  top: calc(100% + 6px);
  right: 0;
  padding: 0.5rem 0.625rem;
  border-radius: 0.5625rem;
  background: #1d1d1f;
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  font-size: 0.78125rem;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  pointer-events: none;
  visibility: hidden;
}
.tip:focus-visible::after {
  visibility: visible;
}
@media (hover: hover) {
  .tip:hover::after {
    visibility: visible;
    transition: visibility 0s 0.3s;
  }
}
.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.tag {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 1.75rem;
  padding: 0 0.625rem 0 0.25rem;
  border-radius: 0.875rem;
  background: ${soft};
  font-size: 0.8125rem;
  font-weight: 600;
}
.tag-sq {
  box-sizing: border-box;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 0.375rem;
}
.tag-sq > svg {
  width: 0.8125rem;
  height: 0.8125rem;
}
.tag-goal {
  gap: 0.3125rem;
  padding: 0 0.625rem;
  background: ${accent};
  color: #fff;
}
.tag-goal > svg {
  flex: none;
  width: 0.75rem;
  height: 0.75rem;
}
.note {
  margin: 0;
  padding: 0.5rem 0.75rem;
  border-radius: 0.625rem;
  background: ${soft};
  color: color-mix(in srgb, ${ink} 88%, ${paper});
  font-size: 0.8125rem;
  line-height: 1.125rem;
}
.note-goal {
  background: color-mix(in srgb, ${accent} 10%, ${paper});
  color: color-mix(in srgb, ${accent} 55%, ${ink});
}
.sub {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}
.sub-title {
  margin: 0;
  color: ${grey};
  font-size: 0.75rem;
  font-weight: 600;
}
.steps {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.step {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.25rem 0.625rem;
  border-radius: 0.625rem;
  background: ${soft};
  text-align: start;
}
.step-i {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 0.625rem;
  background: ${accent};
  color: #fff;
  font-size: 0.6875rem;
  font-weight: 700;
}
.step-n {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.875rem;
}
.step-w {
  flex: none;
  color: ${grey};
  font-size: 0.75rem;
}
.sw {
  box-sizing: border-box;
  flex: none;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 0.25rem;
}
.links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 0.375rem;
  margin: -0.375rem 0;
}
.link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  background: transparent;
  text-align: start;
}
.chip {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2rem;
  padding: 0.25rem 0.625rem;
  border-radius: 1rem;
  background: ${soft};
  font-size: 0.8125rem;
}
.chip > .sw {
  width: 0.625rem;
  height: 0.625rem;
  border-radius: 0.1875rem;
}
.from {
  color: ${grey};
}
.diamond-i {
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  transform: rotate(45deg);
  background: ${ink};
}
.quiet {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin: 0;
  color: ${grey};
  font-size: 0.8125rem;
}
/* The actions one under the other, each the window's width, as the mockup stands them. */
.acts {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.5rem;
}
.go {
  box-sizing: border-box;
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  min-height: ${line(48, 44)};
  padding: 0.25rem 0.75rem;
  border-radius: 0.75rem;
  background: ${accent};
  color: #fff;
  font-size: ${line(16, 15)};
  font-weight: 600;
}
.go:disabled {
  background: #e5e5ea;
  color: #636366;
  cursor: default;
}
.goal-go {
  background: color-mix(in srgb, ${accent} 10%, ${paper});
  color: ${accent};
}
.goal-go.prim {
  background: ${accent};
  color: #fff;
}
.go > svg {
  flex: none;
  width: 0.9375rem;
  height: 0.9375rem;
}
.why {
  display: flex;
  flex: 1 1 100%;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.6875rem 0.75rem;
  border-radius: 0.75rem;
  background: ${soft};
  color: color-mix(in srgb, ${ink} 88%, ${paper});
  font-size: 0.84375rem;
  line-height: 1.35;
}
.why > svg {
  flex: none;
  width: 1rem;
  height: 1rem;
  color: ${grey};
}
/* Words read out and not shown: the separators and states of a step's and a link's name. */
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
`;

/**
 * The rules that give a square of the selector its state's fill, icon colour and frame, by its
 * `data-state`: one table for the mosaic's cells and the map of a week's, so the two never part.
 */
export function cellLooks(selector: string): string {
  return Object.entries(LOOK)
    .map(
      ([state, [fill, word, frame]]) =>
        `${selector}[data-state="${state}"] { background: ${fill}; color: ${word}; border: ${frame}; }`,
    )
    .join("\n");
}

const looks = cellLooks(":is(.sq, .tag-sq, .sw)");
const bars = Object.entries(BAR)
  .map(([state, colour]) => `.bar > [data-state="${state}"] { background: ${colour}; }`)
  .join("\n");

const CSS = `
:host {
  display: block;
}
:host([hidden]) {
  display: none;
}
.mosaic {
  container-type: inline-size;
  color: ${ink};
  overflow-wrap: anywhere;
}
.areas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: ${line(10, 12)};
}
@container (min-width: 45.75rem) {
  .areas {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.area {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${line(8, 10)};
  padding: ${line(12, 14)} ${line(12, 16)} ${line(12, 16)};
  border-radius: ${line(16, 18)};
  background: ${paper};
}
.area.goal {
  box-shadow: 0 0 0 2px ${accent};
}
.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem ${line(8, 10)};
  min-height: ${line(24, 28)};
}
.ini {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${line(24, 28)};
  height: ${line(24, 28)};
  border-radius: ${line(7, 8)};
  background: color-mix(in srgb, ${ink} 6%, ${paper});
  color: color-mix(in srgb, ${ink} 85%, ${paper});
  font-size: ${line(12, 14)};
  font-weight: 700;
}
.ini.goal {
  border-radius: ${line(12, 14)};
  background: ${accent};
  color: #fff;
}
.name {
  flex: 1 1 6rem;
  min-width: 0;
  margin: 0;
  font-size: ${line(15, 16)};
  font-weight: 600;
}
.gain {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: ${line(22, 24)};
  padding: 0 ${line(7, 9)};
  border-radius: ${line(11, 12)};
  background: #e5f6e9;
  color: #1e6b33;
  font-size: 0.75rem;
  font-weight: 700;
}
.gain[hidden] {
  display: none;
}
.count {
  flex: none;
  margin-left: auto;
  color: color-mix(in srgb, ${ink} 65%, ${paper});
  font-size: ${line(12, 13)};
}
.bar {
  display: flex;
  gap: 2px;
  height: ${line(5, 6)};
  overflow: hidden;
  border-radius: 3px;
  background: #f2f2f7;
}
.bar > span {
  flex: 0 1 0;
  min-width: 0;
}
${bars}
.cells {
  display: flex;
  flex-wrap: wrap;
  gap: ${line(0, 4)};
  margin: ${line(-5, -2)};
  padding: 0;
  list-style: none;
}
.cell {
  display: flex;
}
.cell.next {
  margin-inline-start: 0.625rem;
}
.tap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0.75rem;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.tap:focus-visible {
  outline: 3px solid ${accent};
  outline-offset: 0;
}
.sq {
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${line(34, 40)};
  height: ${line(34, 40)};
  border-radius: ${line(9, 10)};
  outline-offset: 2px;
}
${looks}
.sq > svg {
  width: ${line(15, 18)};
  height: ${line(15, 18)};
}
.ring > .sq {
  box-shadow: 0 0 0 2px ${paper}, 0 0 0 4px ${accent};
}
.tap[aria-expanded="true"] > .sq {
  outline: 3px solid ${ink};
}
.star {
  position: absolute;
  top: ${line(-5, -6)};
  right: ${line(-5, -6)};
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${line(16, 18)};
  height: ${line(16, 18)};
  border-radius: 50%;
  background: ${accent};
  box-shadow: 0 0 0 2px ${paper};
}
.star > svg {
  width: ${line(10, 11)};
  height: ${line(10, 11)};
  fill: #fff;
}
.diamond {
  position: absolute;
  bottom: ${line(-3, -4)};
  left: ${line(-3, -4)};
  width: ${line(9, 10)};
  height: ${line(9, 10)};
  transform: rotate(45deg);
  background: ${ink};
  box-shadow: 0 0 0 2px ${paper};
}
/* The cell's name is its words, clipped out of sight: the title in its module's language, then
   its state and its marks. Inline, so that no space comes into the name around its parts. */
.label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
${WINDOW}
@media (forced-colors: active) {
  .area {
    border: 1px solid CanvasText;
  }
  .area.goal {
    outline: 2px solid Highlight;
  }
  .ini {
    border: 1px solid CanvasText;
  }
  .bar {
    border: 1px solid CanvasText;
  }
  .bar > span {
    forced-color-adjust: none;
    background: GrayText;
  }
  .bar > :is([data-state="mastered"], [data-state="review"]) {
    background: CanvasText;
  }
  :is(.sq, .tag-sq, .sw)[data-state] {
    border: 1px solid CanvasText;
    color: CanvasText;
  }
  /* The rings are shadows, which forced colours drop. */
  .ring > .sq {
    outline: 2px solid Highlight;
  }
  .tap[aria-expanded="true"] > .sq {
    outline: 3px solid Highlight;
  }
  .tap:focus-visible {
    outline-color: Highlight;
  }
  .star {
    forced-color-adjust: none;
    background: Highlight;
  }
  .star > svg {
    fill: HighlightText;
  }
  .diamond {
    forced-color-adjust: none;
    background: CanvasText;
    box-shadow: 0 0 0 2px Canvas;
  }
  dialog.pop {
    border: 1px solid CanvasText;
  }
  :is(.x-disc, .tag, .note, .step, .chip, .why) {
    border: 1px solid CanvasText;
  }
  .go {
    border: 2px solid ButtonText;
  }
  .go:disabled {
    border-color: GrayText;
    color: GrayText;
  }
  :is(.tag-goal, .step-i) {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
  .diamond-i {
    forced-color-adjust: none;
    background: CanvasText;
  }
  .tip::after {
    border: 1px solid CanvasText;
  }
  :is(.x, .step, .link, .go):focus-visible {
    outline-color: Highlight;
  }
}
`;

let sheet: CSSStyleSheet | undefined;

/** The sheet of this copy of the module, made once, the first time a mosaic needs it. */
export function mosaicStyles(): CSSStyleSheet {
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
  }
  return sheet;
}
