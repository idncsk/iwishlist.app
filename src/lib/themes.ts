/**
 * Visual themes ("skins") on top of light/dark mode. A site picks one in
 * SITES (`theme`); "auto" switches to seasonal themes by date. Adding a theme:
 * add it here, add a `[data-theme="…"]` palette in globals.css, and any
 * decoration in the root layout.
 */

export const SITE_THEMES = ["default", "christmas"] as const;
export type SiteTheme = (typeof SITE_THEMES)[number];

export const THEME_SETTINGS = [...SITE_THEMES, "auto"] as const;
export type ThemeSetting = (typeof THEME_SETTINGS)[number];

/** Seasonal windows used by "auto" (month is 1-based, inclusive ranges). */
const SEASONS: { theme: SiteTheme; from: [number, number]; to: [number, number] }[] = [
  // Advent to Three Kings' Day.
  { theme: "christmas", from: [12, 1], to: [1, 6] },
];

function inWindow(month: number, day: number, from: [number, number], to: [number, number]) {
  const v = month * 100 + day;
  const a = from[0] * 100 + from[1];
  const b = to[0] * 100 + to[1];
  return a <= b ? v >= a && v <= b : v >= a || v <= b; // windows may wrap over New Year
}

export function resolveSiteTheme(setting: ThemeSetting, now: Date): SiteTheme {
  if (setting !== "auto") return setting;
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return SEASONS.find((s) => inWindow(month, day, s.from, s.to))?.theme ?? "default";
}
