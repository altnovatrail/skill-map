// The mosaic's styles: one constructed sheet, which the shadow root adopts, as the module map's —
// no <style> and no attribute style, so that a strict CSP lets them through; the share of each
// state in an area's bar is set through the CSSOM.
//
// The look is the cognitive map's of the interface mockup: each area a card, its skills as cells
// in their state's fill and icon, the same as app's cells on a module's card. Every size runs along
// one line from the phone's, at a window 390 CSS px wide, to the iPad's, at 1194, and holds beyond
// them, so nothing jumps as the window narrows; the one change of layout is the areas going from
// two columns to one where the mosaic is narrower than two areas of 360 px and their gap. The theme
// is the module map's three custom properties, read inside the shadow tree: the paper of the
// cards, the ink of their words, and the accent of the goal and the focus. A cell's colours are the
// package's, and its icon names its state, so that no colour alone does. With forced colours the
// system's colours stand in. Nothing moves.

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
  none: ["transparent", "#636366", "1px solid #c7c7cc"],
};

/** The bar's part of each state: the mockup's, each 3:1 against the card. */
const BAR: Readonly<Record<string, string>> = {
  mastered: "#30a14e",
  review: "#c77700",
  practising: "#0a84ff",
  ready: "#3d8be0",
};

const looks = Object.entries(LOOK)
  .map(
    ([state, [fill, word, frame]]) =>
      `.sq[data-state="${state}"] { background: ${fill}; color: ${word}; border: ${frame}; }`,
  )
  .join("\n");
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
.tap[aria-pressed="true"] > .sq {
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
  .sq[data-state] {
    border: 1px solid CanvasText;
    color: CanvasText;
  }
  /* The rings are shadows, which forced colours drop. */
  .ring > .sq {
    outline: 2px solid Highlight;
  }
  .tap[aria-pressed="true"] > .sq {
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
