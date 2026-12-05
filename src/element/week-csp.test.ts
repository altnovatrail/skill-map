import { expect, test } from "vitest";

// The map of a week under a strict consumer's policy, in a frame as the mosaic's check has it: its
// styles are one adopted sheet, no node of it has a style of its own, and nothing is refused.

test("under a policy without 'unsafe-inline' the map of a week is styled and nothing is refused", async () => {
  const fixture = new URL("./week-csp.fixture.ts", import.meta.url).href;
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
      ringed: 2,
      sheets: 1,
      inline: 0,
      pressed: 1,
    });
  } finally {
    frame.remove();
  }
});
