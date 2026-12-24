import { describe, expect, it } from "vitest";
import { agreement, hasAgreed } from "./consent";

describe("agreeing to the privacy policy", () => {
  it("counts only for the policy in force", () => {
    expect(hasAgreed(agreement())).toBe(true);
    expect(hasAgreed({ privacy_policy: "2020-01-01" })).toBe(false);
  });
  it("is never assumed", () => {
    expect(hasAgreed(undefined)).toBe(false);
    expect(hasAgreed({})).toBe(false);
    expect(hasAgreed({ privacy_policy: true })).toBe(false);
  });
});
