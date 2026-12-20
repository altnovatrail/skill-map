// Written by scripts/demo-data.ts from the module index of a release of modules and the format
// file of a release of spec, verified by spec's release-verify and held by their sha256 since:
// `just demo-pin` writes it anew. Do not edit it by hand.

/** The module index the demo's graphs come from, and its digest. */
export const RELEASE = {
  release: "modules v0.2.23",
  file: "module-index.json",
  sha256: "20991d8712052ff65b71d834376c2e157091baee735fa44ead1d97f688f5f674",
} as const;

/** The format file the demo's vectors of tiers come from, and its digest. */
export const FORMAT_FILE = {
  release: "spec v0.31.0",
  file: "format-0.7.tar.gz",
  sha256: "5e9ad0c7fda91141cc25371e2920c485e574b732fe836437e8a9fa5b494fc303",
} as const;
