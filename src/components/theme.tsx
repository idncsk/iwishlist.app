"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { SiteTheme } from "@/lib/themes";

export type Theme = "light" | "dark" | "system";
const KEY = "theme";

/** Runs in <head> before first paint (see root layout); keep in sync with applyTheme. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})()`;

function readTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

const mq = () => window.matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && mq().matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  return dark;
}

type Ctx = {
  theme: Theme;
  resolved: "light" | "dark";
  setTheme: (t: Theme) => void;
  /** Visual theme of the current site (e.g. "christmas"), see lib/themes.ts. */
  siteTheme: SiteTheme;
};
const ThemeCtx = createContext<Ctx>({ theme: "system", resolved: "light", setTheme: () => {}, siteTheme: "default" });

/* Snow on/off: a per-viewer convenience in localStorage, shared by the
   snowfall canvas and the menu toggle. */
const SNOW_KEY = "snow";
const snowListeners = new Set<() => void>();

export function snowEnabled(): boolean {
  try {
    return localStorage.getItem(SNOW_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSnowEnabled(on: boolean) {
  try {
    localStorage.setItem(SNOW_KEY, on ? "on" : "off");
  } catch {}
  snowListeners.forEach((l) => l());
}

export function subscribeSnow(cb: () => void) {
  snowListeners.add(cb);
  return () => {
    snowListeners.delete(cb);
  };
}

const subscribeSystem = (cb: () => void) => {
  const m = mq();
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function ThemeProvider({ siteTheme, children }: { siteTheme: SiteTheme; children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => (typeof window === "undefined" ? "system" : readTheme()));
  const systemDark = useSyncExternalStore(subscribeSystem, () => mq().matches, () => false);
  const resolved = theme === "dark" || (theme === "system" && systemDark) ? "dark" : "light";

  useEffect(() => {
    applyTheme(theme);
  }, [theme, systemDark]);

  const setTheme = useCallback((t: Theme) => {
    try {
      localStorage.setItem(KEY, t);
    } catch {}
    setThemeState(t);
  }, []);

  return <ThemeCtx.Provider value={{ theme, resolved, setTheme, siteTheme }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
