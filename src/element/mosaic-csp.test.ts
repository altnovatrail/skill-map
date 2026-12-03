import { expect, test } from "vitest";

// The mosaic under a strict consumer's policy, in a frame as the module map's check has it: its
// styles are one adopted sheet, the share of each state in an area's bar and the place of a skill's
// window go through the CSSOM, and nothing is refused.

test("under a policy without 'unsafe-inline' the mosaic is styled and nothing is refused", async () => {
  const fixture = new URL("./mosaic-csp.fixture.ts", import.meta.url).href;
  const own = navigator.userAgent.includes("Firefox/") ? location.origin : "'self'";
  const frame = document.createElement("iframe");
  frame.srcdoc = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src ${own}; script-src ${own}; style-src ${own}">
<script type="module" src="${fixture}"></script></head><body></body></html>`;
  document.body.append(frame);
  try {
    const window = () => frame.contentWindow as (Window & { cspResult?: unknown }) | null;
    await expect.poll(() => window()?.cspResult, { timeout: 10_000 }).toBeDefined();
    expect(window()?.cspResult).toEqual({
      violations: [],
      display: "flex",
      grow: "1",
      sheets: 1,
      inline: 0,
      selected: 1,
      window: true,
      placed: true,
    });
  } finally {
    frame.remove();
  }
});
