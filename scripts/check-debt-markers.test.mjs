import { describe, expect, it } from "vitest";
import { findViolations, isScanned } from "./check-debt-markers.mjs";

describe("findViolations", () => {
  it("accepts markers that name an issue", () => {
    expect(findViolations("a.ts", "// TODO(#12): x\n/* FIXME(#3) */")).toEqual([]);
  });

  it("reports each bare marker with its line", () => {
    expect(findViolations("a.ts", "ok\n// TODO: x HACK\n// XXX(#)")).toEqual([
      "a.ts:2: TODO must name its tech-debt issue, as in TODO(#123)",
      "a.ts:2: HACK must name its tech-debt issue, as in HACK(#123)",
      "a.ts:3: XXX must name its tech-debt issue, as in XXX(#123)",
    ]);
  });

  it("ignores markers inside longer words", () => {
    expect(findViolations("a.ts", "const TODOS = []; hackathon")).toEqual([]);
  });
});

describe("isScanned", () => {
  it("scans source files and skips docs, JSON and the check itself", () => {
    expect(isScanned("src/lib/strength.ts")).toBe(true);
    expect(isScanned("Makefile")).toBe(true);
    expect(isScanned("README.md")).toBe(false);
    expect(isScanned("package-lock.json")).toBe(false);
    expect(isScanned("scripts/check-debt-markers.mjs")).toBe(false);
  });
});
