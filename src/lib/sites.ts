import { z } from "zod";
import { THEME_SETTINGS } from "./themes";

/**
 * A "site" is one domain/brand served by this single deployment
 * (e.g. iwishlist.app and darujmi.sk). Configured via the SITES env var
 * (JSON array); the first entry is the default. See docs/PRD.md §5.5.
 */

export const LOCALES = ["en", "sk", "de"] as const;
export type Locale = (typeof LOCALES)[number];

const siteSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Canonical host, optionally with port (e.g. "iwishlist.app", "localhost:3000"). */
  host: z.string().min(1).toLowerCase(),
  /** Brand name shown in UI, emails and OG images. */
  name: z.string().min(1),
  locale: z.enum(LOCALES),
  /** Sender for transactional email, e.g. "iWishlist <hello@iwishlist.app>". */
  mailFrom: z.string().optional(),
  /** Visual theme: "default", "christmas", or "auto" (seasonal by date). See lib/themes.ts. */
  theme: z.enum(THEME_SETTINGS).default("auto"),
  /** Operator shown on legal pages (GDPR controller), e.g. "Jane Doe, Bratislava". */
  operator: z.string().optional(),
  /** Contact for privacy / data requests. */
  contactEmail: z.string().email().optional(),
});

export type Site = z.infer<typeof siteSchema> & {
  /** Absolute origin, e.g. "https://iwishlist.app". */
  origin: string;
};

const DEV_SITES = [
  { id: "iwishlist", host: "localhost:3000", name: "iWishlist", locale: "en" },
  { id: "darujmi", host: "darujmi.localhost:3000", name: "darujmi.sk", locale: "sk" },
];

function isLocalHost(host: string) {
  const name = host.split(":")[0];
  return name === "localhost" || name.endsWith(".localhost") || name === "127.0.0.1";
}

function loadSites(): Site[] {
  const raw = process.env.SITES;
  let input: unknown;
  if (raw) {
    try {
      input = JSON.parse(raw);
    } catch {
      throw new Error("SITES env var is not valid JSON");
    }
  } else if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    // Sites are runtime config (one build serves any domains), so `next build`
    // may run without SITES; a running production server may not.
    throw new Error("SITES env var is required in production (see .env.example)");
  } else {
    input = DEV_SITES;
  }

  const parsed = z.array(siteSchema).min(1).safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid SITES config: ${parsed.error.message}`);
  }

  const ids = new Set<string>();
  const hosts = new Set<string>();
  for (const s of parsed.data) {
    if (ids.has(s.id) || hosts.has(s.host)) {
      throw new Error(`Duplicate site id or host in SITES: ${s.id} / ${s.host}`);
    }
    ids.add(s.id);
    hosts.add(s.host);
  }

  return parsed.data.map((s) => ({
    ...s,
    origin: `${isLocalHost(s.host) ? "http" : "https"}://${s.host}`,
  }));
}

let cache: Site[] | undefined;

export function getSites(): Site[] {
  cache ??= loadSites();
  return cache;
}

export function getDefaultSite(): Site {
  return getSites()[0];
}

export function getSiteById(id: string | null | undefined): Site {
  return getSites().find((s) => s.id === id) ?? getDefaultSite();
}

/** Exact match against the allowlist. Returns undefined for unknown hosts. */
export function findSiteByHost(host: string | null | undefined): Site | undefined {
  if (!host) return undefined;
  const h = host.trim().toLowerCase();
  return getSites().find((s) => s.host === h);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
