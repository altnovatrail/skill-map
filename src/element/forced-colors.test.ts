import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { button, examples, mount, mounted, settled, sheet, tile, useMap } from "./map.fixture.js";

// The map with forced colours, in a browser context that is in the mode from the start: the
// system's colours stand in for the consumer's theme, and the chosen tile and its chain stay apart
// from the others by the system's highlight. vitest.config.ts runs this file alone, in a project of its
// own, as canvas does.

useMap();

/** The colour a system colour keyword computes to here, read off an element of the page. */
function system(keyword: string): string {
  const swatch = document.createElement("div");
  swatch.style.color = keyword;
  document.body.append(swatch);
  const colour = getComputedStyle(swatch).color;
  swatch.remove();
  return colour;
}

test("with forced colours the tiles are the system's buttons, whatever the consumer's theme", async () => {
  expect(matchMedia("(forced-colors: active)").matches).toBe(true);
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-skill-map-paper", "rgb(10, 20, 30)");
  theme.style.setProperty("--novatrail-skill-map-ink", "rgb(240, 0, 0)");
  theme.style.setProperty("--novatrail-skill-map-accent", "rgb(0, 200, 0)");
  document.body.append(theme);
  try {
    await mount({ view: "learner" }, undefined, theme);
    const quarters = button("Quarters, Locked");
    // Read now, as strings: the declaration getComputedStyle gives is live.
    const { color, backgroundColor, borderTopColor } = getComputedStyle(quarters);
    expect(color).toBe(system("ButtonText"));
    expect(backgroundColor).toBe(system("ButtonFace"));
    expect(borderTopColor).toBe(system("ButtonBorder"));
    // The icon is drawn in its tile's colour.
    expect(getComputedStyle(quarters.querySelector("svg") as Element).fill).toBe(
      system("ButtonText"),
    );

    await userEvent.click(tile("Quarters, Locked"));
    const expanded = getComputedStyle(quarters);
    expect(expanded.backgroundColor).toBe(system("Highlight"));
    expect(expanded.color).toBe(system("HighlightText"));
    expect(expanded.backgroundColor).not.toBe(backgroundColor);
    expect(expanded.color).not.toBe(color);
    expect(getComputedStyle(button("Halves, In progress")).borderTopColor).toBe(
      system("Highlight"),
    );
    expect(getComputedStyle(button("Draw shares, Not assessed")).color).toBe(system("GrayText"));
    // The chain's lines take the system's highlight, as its tiles do.
    const chain = mounted().shadowRoot?.querySelector(".lines.over path") as Element;
    expect(getComputedStyle(chain).stroke).toBe(system("Highlight"));
    const heading = mounted().shadowRoot?.querySelector("h3") as HTMLElement;
    expect(getComputedStyle(heading).backgroundColor).toBe(system("Canvas"));
    const details = mounted().shadowRoot?.getElementById("details") as HTMLElement;
    expect(getComputedStyle(details).color).toBe(system("CanvasText"));
    expect(getComputedStyle(details).backgroundColor).toBe(system("Canvas"));
  } finally {
    mounted().remove();
    theme.remove();
  }
});

test("with forced colours the sheet of examples is framed on the system's canvas, its arrows the system's buttons, and its skeleton still", async () => {
  const theme = document.createElement("div");
  theme.style.setProperty("--novatrail-skill-map-paper", "rgb(10, 20, 30)");
  document.body.append(theme);
  try {
    const map = await mount({ view: "learner" }, undefined, theme);
    await userEvent.click(tile("Share with a remainder, Ready to start"));
    map.examples = examples("loading");
    await settled();
    const paper = getComputedStyle(sheet()?.querySelector(".paper") as Element);
    expect(paper.backgroundColor).toBe(system("Canvas"));
    expect(paper.borderTopColor).toBe(system("CanvasText"));
    expect(paper.borderTopStyle).toBe("solid");
    const arrow = getComputedStyle(sheet()?.querySelector(".arrow.next") as Element);
    expect(arrow.backgroundColor).toBe(system("ButtonFace"));
    expect(arrow.color).toBe(system("ButtonText"));
    const shape = getComputedStyle(sheet()?.querySelector(".skeleton") as Element);
    expect(shape.borderTopStyle).toBe("dashed");
    expect(shape.animationName).toBe("none");
  } finally {
    mounted().remove();
    theme.remove();
  }
});
