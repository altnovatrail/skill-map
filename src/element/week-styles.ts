// The styles of the map of a week: one constructed sheet, which the shadow root adopts, as the
// mosaic's — no <style> and no attribute style, so that a strict CSP lets them through.
//
// The look is the week's map of Progress in the interface mockup: a row per area, its initial or
// its number in the goal, its title and its count, and its cells, those mastered in the week
// ringed in the accent. Below 34 rem of the element's own width a row is a card of the paper, its
// words over its cells, the row pressed tinted and framed in the accent; from 34 rem, about the
// width app gives it at a window of 600 CSS px, where app's layout changes, a row is one line on
// the card app draws around it, its words in a column of their own, the row pressed grey. Every
// size runs along one line from the phone's, at a window 390 CSS px wide, to the iPad's, at 1194,
// so nothing jumps as the window narrows. A cell's fill, icon and frame are the mosaic's, by one
// table; a cell's background follows a new week in 0.3 s, and at once under reduced motion. The
// theme is the module map's three custom properties. With forced colours the system's colours
// stand in.

import { cellLooks, line } from "./mosaic-styles.js";

const paper = "var(--novatrail-skill-map-paper, #fff)";
const ink = "var(--novatrail-skill-map-ink, #1d1d1f)";
const accent = "var(--novatrail-skill-map-accent, #1d4ed8)";

const CSS = `
:host {
  display: block;
}
:host([hidden]) {
  display: none;
}
.week {
  container-type: inline-size;
  color: ${ink};
  overflow-wrap: anywhere;
}
.rows {
  display: flex;
  flex-direction: column;
  gap: ${line(6, 4)};
  margin: 0;
  padding: 0;
  list-style: none;
}
.rows > li {
  display: flex;
  min-width: 0;
}
/* A row's ground, which the gap of a ring takes too, so that it shows no halo on a row pressed. */
.row {
  --ground: ${paper};
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: ${line(8, 10)};
  width: 100%;
  min-height: ${line(0, 56)};
  margin: 0;
  padding: ${line(10, 5)} ${line(12, 8)};
  border: ${line(1.5, 0)} solid ${paper};
  border-radius: 0.875rem;
  background: var(--ground);
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.row:focus-visible {
  outline: 3px solid ${accent};
  outline-offset: 0;
}
.row[aria-pressed="true"] {
  --ground: color-mix(in srgb, ${accent} 10%, ${paper});
  border-color: ${accent};
}
.top {
  display: flex;
  align-items: center;
  gap: ${line(8, 10)};
  min-width: 0;
}
.ini {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${line(22, 26)};
  height: ${line(22, 26)};
  border-radius: ${line(6, 8)};
  background: color-mix(in srgb, ${ink} 6%, ${paper});
  color: color-mix(in srgb, ${ink} 85%, ${paper});
  font-size: ${line(11, 13)};
  font-weight: 700;
}
.row[aria-pressed="true"] .ini:not(.goal) {
  background: ${paper};
}
.ini.goal {
  border-radius: ${line(11, 13)};
  background: ${accent};
  color: #fff;
}
.words {
  flex: 1 1 auto;
  display: flex;
  align-items: baseline;
  gap: ${line(8, 0)};
  min-width: 0;
}
.name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.0625rem;
}
.count {
  flex: none;
  margin-top: ${line(0, 3)};
  color: color-mix(in srgb, ${ink} 65%, ${paper});
  font-size: 0.75rem;
  line-height: 1rem;
}
.row[aria-pressed="true"] .count {
  color: color-mix(in srgb, ${accent} 55%, ${ink});
}
.cells {
  flex: 1 1 auto;
  display: flex;
  flex-wrap: wrap;
  gap: ${line(4, 6)};
  min-width: 0;
}
.hc {
  flex: none;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${line(15, 22)};
  height: ${line(15, 22)};
  border-radius: ${line(4, 6)};
  transition: background-color 0.3s ease;
}
${cellLooks(".hc")}
.hc > svg {
  width: ${line(11, 12)};
  height: ${line(11, 12)};
}
.hc.ring {
  box-shadow: 0 0 0 ${line(1.5, 2)} var(--ground), 0 0 0 ${line(3, 4)} ${accent};
}
/* Words read out and not shown: the separators of a row's name. */
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .hc {
    transition: none;
  }
}
@container (min-width: 34rem) {
  .row {
    flex-direction: row;
    align-items: center;
    border-color: transparent;
  }
  .row[aria-pressed="true"] {
    --ground: color-mix(in srgb, ${ink} 6%, ${paper});
    border-color: transparent;
  }
  .row[aria-pressed="true"] .count {
    color: color-mix(in srgb, ${ink} 65%, ${paper});
  }
  .top {
    flex: none;
  }
  .words {
    flex: none;
    display: block;
    width: 9.375rem;
  }
  .name,
  .count {
    display: block;
  }
}
@media (forced-colors: active) {
  .row {
    border: 1px solid CanvasText;
  }
  /* The row pressed is framed in Highlight and lined inside it, its frame as thin as any row's, so
     nothing moves as it is pressed; the focus ring stands outside every frame. */
  .row[aria-pressed="true"] {
    border-color: Highlight;
    outline: 2px solid Highlight;
    outline-offset: -3px;
  }
  .row:focus-visible {
    outline: 3px solid Highlight;
    outline-offset: 1px;
  }
  .ini {
    border: 1px solid CanvasText;
  }
  .hc[data-state] {
    border: 1px solid CanvasText;
    color: CanvasText;
  }
  /* The ring is a shadow, which forced colours drop. */
  .hc.ring {
    outline: 2px solid Highlight;
    outline-offset: 1px;
  }
}
`;

let sheet: CSSStyleSheet | undefined;

/** The sheet of this copy of the module, made once, the first time a map of a week needs it. */
export function weekStyles(): CSSStyleSheet {
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
  }
  return sheet;
}
