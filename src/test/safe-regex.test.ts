import { describe, it, expect } from "vitest";
import { compileSafeRegex, isRiskyPattern } from "@/lib/netlens/safe-regex";

describe("safe regex", () => {
  it("rejects catastrophic patterns", () => {
    for (const p of ["(a+)+$", "(a|aa)*", "(.*a){20}", "(\\w+\\s?)*$", "(a)\\1"]) expect(isRiskyPattern(p)).toBe(true);
  });
  it("allows ordinary patterns", () => {
    for (const p of ["^GET /", "dns|http", "10\\.0\\.\\d+\\.\\d+", "(foo)?bar", "a+b*"]) expect(() => compileSafeRegex(p)).not.toThrow();
  });
  it("rejects very long patterns", () => {
    expect(() => compileSafeRegex("a".repeat(201))).toThrow();
  });
});
