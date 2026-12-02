import { beforeEach, describe, expect, it, vi } from "vitest";

const SITES = [
  { id: "iwishlist", host: "iwishlist.app", name: "iWishlist", locale: "en" },
  { id: "darujmi", host: "darujmi.sk", name: "darujmi.sk", locale: "sk" },
];

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v as string);
  return import("@/lib/sites");
}

describe("sites", () => {
  beforeEach(() => vi.unstubAllEnvs());

  it("parses SITES and derives https origins", async () => {
    const s = await load({ SITES: JSON.stringify(SITES), NODE_ENV: "production" });
    expect(s.getDefaultSite().id).toBe("iwishlist");
    expect(s.getSiteById("darujmi").origin).toBe("https://darujmi.sk");
  });
  it("matches hosts exactly (allowlist)", async () => {
    const s = await load({ SITES: JSON.stringify(SITES) });
    expect(s.findSiteByHost("DARUJMI.sk")?.id).toBe("darujmi");
    expect(s.findSiteByHost("evil.darujmi.sk")).toBeUndefined();
    expect(s.findSiteByHost("darujmi.sk.evil.com")).toBeUndefined();
    expect(s.findSiteByHost(null)).toBeUndefined();
  });
  it("uses http for localhost dev sites", async () => {
    const s = await load({ SITES: undefined, NODE_ENV: "development" });
    expect(s.getDefaultSite().origin).toBe("http://localhost:3000");
  });
  it("fails fast on invalid config", async () => {
    const s = await load({ SITES: JSON.stringify([{ id: "x", host: "a.b", name: "A", locale: "fr" }]) });
    expect(() => s.getSites()).toThrow(/Invalid SITES/);
    const s2 = await load({ SITES: JSON.stringify([SITES[0], { ...SITES[1], host: "iwishlist.app" }]) });
    expect(() => s2.getSites()).toThrow(/Duplicate/);
  });
  it("requires SITES in production at runtime but not during build", async () => {
    const s = await load({ SITES: undefined, NODE_ENV: "production", NEXT_PHASE: undefined });
    expect(() => s.getSites()).toThrow(/required/);
    const s2 = await load({ SITES: undefined, NODE_ENV: "production", NEXT_PHASE: "phase-production-build" });
    expect(s2.getSites().length).toBeGreaterThan(0);
  });
});
