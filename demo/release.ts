// Written by scripts/demo-data.ts from the module index of a release of modules and the format
// file of a release of spec, verified by spec's release-verify and held by their sha256 since:
// `just demo-pin` writes it anew. Do not edit it by hand.

/** The module index the demo's graphs come from, and its digest. */
export const RELEASE = {
  release: "modules v0.6.1",
  file: "module-index.json",
  sha256: "d2a056e5dd23c82dd0e486ba331b3449b99e7e3728705677be97383831b2ebb0",
} as const;

/** The format file the demo's vectors of tiers come from, and its digest. */
export const FORMAT_FILE = {
  release: "spec v0.36.2",
  file: "format-0.10.tar.gz",
  sha256: "a5f04c7afe70ea13c7143c790f5bf44a54e8dc33e69d05547209344f0ca13fd0",
} as const;
