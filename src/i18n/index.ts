import type { Locale } from "@/lib/sites";
import en, { type Dictionary } from "./en";
import sk from "./sk";
import de from "./de";

const dictionaries: Record<Locale, Dictionary> = { en, sk, de };

export type { Dictionary };
export { fmt } from "./fmt";

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
