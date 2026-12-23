// Written by scripts/demo-data.ts from the module index of a release of modules and the format
// file of a release of spec, verified by spec's release-verify and held by their sha256 since:
// `just demo-pin` writes it anew. Do not edit it by hand.

/** The module index the demo's graphs come from, and its digest. */
export const RELEASE = {
  release: "modules v0.7.0",
  file: "module-index.json",
  sha256: "8669f43e61704e83c6816565b9907d479aa38d151ba0417304f949bbd283b6d9",
} as const;

/** The format file the demo's vectors of tiers come from, and its digest. */
export const FORMAT_FILE = {
  release: "spec v0.37.0",
  file: "format-0.11.tar.gz",
  sha256: "94e280ce80dbc58bbd329bd771f64bfa756fbab509f7edd5b53b13528a3eadad",
} as const;
