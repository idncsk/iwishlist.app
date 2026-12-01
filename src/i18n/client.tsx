"use client";
import { createContext, useContext } from "react";
import type { Locale } from "@/lib/sites";
import type { Dictionary } from "./en";

type I18n = { t: Dictionary; locale: Locale; siteName: string };

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ value, children }: { value: I18n; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return v;
}

export { fmt } from "./fmt";
