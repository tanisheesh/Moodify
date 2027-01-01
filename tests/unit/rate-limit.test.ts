import { describe, expect, it } from "vitest";
import { isRateLimited } from "@/lib/rate-limit";

const RULE = { limit: 2, windowMs: 1000 };

describe("isRateLimited", () => {
  it("blocks over the limit and recovers after the window", () => {
    expect(isRateLimited("a", RULE, 0)).toBe(false);
    expect(isRateLimited("a", RULE, 500)).toBe(false);
    expect(isRateLimited("a", RULE, 900)).toBe(true);
    expect(isRateLimited("a", RULE, 1000)).toBe(false);
  });

  it("counts each key separately", () => {
    expect(isRateLimited("b", { ...RULE, limit: 1 }, 0)).toBe(false);
    expect(isRateLimited("c", { ...RULE, limit: 1 }, 0)).toBe(false);
  });
});
