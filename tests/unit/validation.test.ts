import { describe, expect, it } from "vitest";
import { listInput, normalizeLink } from "@/lib/lists/validation";

const base = { name: "Birthday", items: [{ title: "Book" }] };

describe("normalizeLink", () => {
  it("adds https:// to bare domains", () => {
    expect(normalizeLink("martinus.sk/hobit")).toBe("https://martinus.sk/hobit");
    expect(normalizeLink("  www.example.com ")).toBe("https://www.example.com");
  });
  it("leaves full URLs and non-links alone", () => {
    expect(normalizeLink("http://a.sk/x")).toBe("http://a.sk/x");
    expect(normalizeLink("just words")).toBe("just words");
    expect(normalizeLink("")).toBe("");
  });
});

describe("listInput", () => {
  it("accepts a minimal list and applies defaults", () => {
    const r = listInput.parse(base);
    expect(r.accessLevel).toBe("public");
    expect(r.spoilerProtection).toBe(true);
    expect(r.items[0]).toMatchObject({ title: "Book", quantity: 1, link: null, description: null });
  });
  it("requires a name and item titles", () => {
    expect(listInput.safeParse({ ...base, name: "  " }).success).toBe(false);
    expect(listInput.safeParse({ ...base, items: [{ title: "" }] }).success).toBe(false);
  });
  it("only allows http(s) links", () => {
    expect(listInput.safeParse({ ...base, items: [{ title: "x", link: "javascript:alert(1)" }] }).success).toBe(false);
    expect(listInput.safeParse({ ...base, items: [{ title: "x", link: "data:text/html,hi" }] }).success).toBe(false);
    expect(listInput.parse({ ...base, items: [{ title: "x", link: "shop.sk/a" }] }).items[0].link).toBe("https://shop.sk/a");
  });
  it("enforces limits", () => {
    expect(listInput.safeParse({ ...base, name: "x".repeat(129) }).success).toBe(false);
    expect(listInput.safeParse({ ...base, items: Array.from({ length: 101 }, () => ({ title: "x" })) }).success).toBe(false);
    expect(listInput.safeParse({ ...base, items: [{ title: "x", quantity: 0 }] }).success).toBe(false);
    expect(listInput.safeParse({ ...base, password: "abc" }).success).toBe(false);
  });
  it("rejects bad dates and unknown enums", () => {
    expect(listInput.safeParse({ ...base, eventDate: "1.12.2026" }).success).toBe(false);
    expect(listInput.safeParse({ ...base, occasion: "party" }).success).toBe(false);
    expect(listInput.parse({ ...base, eventDate: "" }).eventDate).toBeNull();
  });
});
