import { describe, expect, it } from "vitest";
import en from "@/i18n/en";
import sk from "@/i18n/sk";

function keys(o: unknown, prefix = ""): string[] {
  if (typeof o !== "object" || o === null) return [prefix];
  if (Array.isArray(o)) return [`${prefix}[${o.length}]`, ...o.flatMap((v, i) => keys(v, `${prefix}[${i}]`))];
  return Object.entries(o).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

function placeholders(o: unknown, prefix = ""): string[] {
  if (typeof o === "string") return [...o.matchAll(/\{(\w+)\}/g)].map((m) => `${prefix}:${m[1]}`).sort();
  if (typeof o !== "object" || o === null) return [];
  return Object.entries(o).flatMap(([k, v]) => placeholders(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  it("SK has exactly the EN keys", () => {
    expect(keys(sk).sort()).toEqual(keys(en).sort());
  });
  it("use the same {placeholders}", () => {
    // Keys where SK grammar needs a different variable (Slovak declines names).
    const allowed = ["email.reminder.subject"];
    const strip = (xs: string[]) => xs.filter((x) => !allowed.some((a) => x.startsWith(`${a}:`)));
    expect(strip(placeholders(sk)).sort()).toEqual(strip(placeholders(en)).sort());
  });
});
