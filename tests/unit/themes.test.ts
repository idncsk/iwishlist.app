import { describe, expect, it } from "vitest";
import { resolveSiteTheme } from "@/lib/themes";

const d = (s: string) => new Date(`${s}T12:00:00`);

describe("resolveSiteTheme", () => {
  it("auto is Christmas from Dec 1 to Jan 6 (across New Year)", () => {
    for (const day of ["2026-12-01", "2026-12-24", "2026-12-31", "2027-01-01", "2027-01-06"]) {
      expect(resolveSiteTheme("auto", d(day))).toBe("christmas");
    }
    for (const day of ["2026-11-30", "2027-01-07", "2026-07-15"]) {
      expect(resolveSiteTheme("auto", d(day))).toBe("default");
    }
  });
  it("explicit settings ignore the date", () => {
    expect(resolveSiteTheme("christmas", d("2026-07-15"))).toBe("christmas");
    expect(resolveSiteTheme("default", d("2026-12-24"))).toBe("default");
  });
});
