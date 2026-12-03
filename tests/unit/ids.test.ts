import { describe, expect, it } from "vitest";
import { SHARE_CODE_RE, newListId, newShareCode } from "@/lib/lists/ids";
import { safePath } from "@/lib/safe-path";

describe("share codes", () => {
  it("are 8 chars from the unambiguous alphabet", () => {
    for (let i = 0; i < 500; i++) {
      const c = newShareCode();
      expect(c).toMatch(SHARE_CODE_RE);
      expect(c).not.toMatch(/[01ilo]/);
    }
  });
  it("don't collide in practice", () => {
    const set = new Set(Array.from({ length: 5000 }, newShareCode));
    expect(set.size).toBe(5000);
  });
});

describe("list ids", () => {
  it("are 10 URL-safe chars from the unambiguous alphabet", () => {
    for (let i = 0; i < 500; i++) expect(newListId()).toMatch(/^[2-9a-hjkmnp-z]{10}$/);
  });
});

describe("safePath (open-redirect guard)", () => {
  it("allows same-origin paths", () => {
    expect(safePath("/l/abc?reserve=1")).toBe("/l/abc?reserve=1");
  });
  it("rejects absolute and protocol-relative URLs", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil", "", null, undefined]) {
      expect(safePath(bad)).toBe("/dashboard");
    }
  });
});
