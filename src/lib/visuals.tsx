import {
  BabyIcon,
  BookOpenIcon,
  CakeIcon,
  GiftIcon,
  HeartIcon,
  type LucideIcon,
  PartyPopperIcon,
  PlaneIcon,
  ShirtIcon,
  SmartphoneIcon,
  SparklesIcon,
  TreePineIcon,
} from "lucide-react";
import type { ItemType, Occasion } from "@/db/schema";

/** Item kinds: icon + soft accent, so cards without images still look varied (PRD Q2). */
export const ITEM_TYPE_VISUALS: Record<ItemType, { icon: LucideIcon; tone: string }> = {
  book: { icon: BookOpenIcon, tone: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  trip: { icon: PlaneIcon, tone: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" },
  clothing: { icon: ShirtIcon, tone: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" },
  electronics: { icon: SmartphoneIcon, tone: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300" },
  experience: { icon: SparklesIcon, tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  other: { icon: GiftIcon, tone: "bg-stone-100 text-stone-700 dark:bg-stone-900 dark:text-stone-300" },
};

export const DEFAULT_ITEM_VISUAL = ITEM_TYPE_VISUALS.other;

export const OCCASION_ICONS: Record<Occasion, LucideIcon> = {
  birthday: CakeIcon,
  nameday: PartyPopperIcon,
  christmas: TreePineIcon,
  wedding: HeartIcon,
  baby: BabyIcon,
  other: GiftIcon,
};

const INTL_LOCALES = { en: "en-GB", sk: "sk-SK", de: "de-DE" } as const;

/** Formats a YYYY-MM-DD date for display without timezone drift. */
export function formatDate(date: string, locale: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(INTL_LOCALES[locale as keyof typeof INTL_LOCALES] ?? "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
