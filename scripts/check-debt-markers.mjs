#!/usr/bin/env node
// TODO/FIXME/HACK/XXX in tracked source files must name their tech-debt issue,
// as in `TODO(#123): ...` (see docs/agents/tech-debt.md). Markdown, JSON and
// lockfiles are not scanned.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const MARKER = /\b(TODO|FIXME|HACK|XXX)\b(?!\(#\d+\))/g;
const SUFFIXES = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".css",
  ".html",
  ".sh",
  ".yml",
  ".yaml",
]);
const NAMES = new Set(["Makefile", "Dockerfile"]);
// These files spell the markers out to define and test the check itself.
const EXEMPT = new Set(["scripts/check-debt-markers.mjs", "scripts/check-debt-markers.test.mjs"]);

export function isScanned(path) {
  return !EXEMPT.has(path) && (SUFFIXES.has(extname(path)) || NAMES.has(basename(path)));
}

export function findViolations(path, text) {
  return text
    .split("\n")
    .flatMap((line, index) =>
      [...line.matchAll(MARKER)].map(
        (match) =>
          `${path}:${index + 1}: ${match[1]} must name its tech-debt issue, as in ${match[1]}(#123)`,
      ),
    );
}

function main() {
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((path) => path && isScanned(path));
  const violations = files.flatMap((path) => findViolations(path, readFileSync(path, "utf8")));
  for (const violation of violations) console.error(violation);
  if (violations.length > 0) {
    console.error("See docs/agents/tech-debt.md for how to record debt.");
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
