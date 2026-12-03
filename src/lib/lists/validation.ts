import { z } from "zod";
import { ACCESS_LEVELS, ITEM_TYPES, OCCASIONS, PRIORITIES } from "@/db/schema";

// No `new Function` JIT: keeps the strict CSP (no 'unsafe-eval') quiet.
z.config({ jitless: true });

/** Shared by the list editor (client) and the server actions. PRD §3.4. */

export const LIMITS = {
  name: 128,
  description: 512,
  itemTitle: 128,
  itemDescription: 2048,
  link: 2048,
  password: 64,
  minPassword: 4,
  softItems: 20,
  maxItems: 100,
  maxQuantity: 99,
} as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

/** "martinus.sk/hobit" → "https://martinus.sk/hobit" (people rarely type the scheme). */
export function normalizeLink(v: string): string {
  const s = v.trim();
  if (s && !/^[a-z][a-z0-9+.-]*:/i.test(s) && /^[^\s/]+\.[^\s/]+/.test(s)) return `https://${s}`;
  return s;
}

const httpUrl = z
  .string()
  .max(LIMITS.link)
  .transform(normalizeLink)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .transform((v) => v ?? null)
  .refine((v) => {
    if (v === null) return true;
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "invalidLink");

export const itemInput = z.object({
  /** Existing item id when editing; absent for new items. */
  id: z.string().max(64).optional(),
  title: z.string().trim().min(1, "required").max(LIMITS.itemTitle),
  description: optionalText(LIMITS.itemDescription),
  link: httpUrl,
  priority: z.enum(PRIORITIES).nullable().optional().transform((v) => v ?? null),
  type: z.enum(ITEM_TYPES).nullable().optional().transform((v) => v ?? null),
  quantity: z.coerce.number().int().min(1).max(LIMITS.maxQuantity).default(1),
});

const settingsShape = {
  name: z.string().trim().min(1, "required").max(LIMITS.name),
  description: optionalText(LIMITS.description),
  occasion: z.enum(OCCASIONS).nullable().optional().transform((v) => v ?? null),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null))
    .transform((v) => v ?? null),
  accessLevel: z.enum(ACCESS_LEVELS).default("public"),
  /** New list password; empty/absent keeps the current one when editing. */
  password: z
    .string()
    .max(LIMITS.password)
    .optional()
    .transform((v) => (v ? v : null)),
  spoilerProtection: z.boolean().default(true),
  autoFulfil: z.boolean().default(false),
};

const passwordLongEnough = (v: { password: string | null }) => !v.password || v.password.length >= LIMITS.minPassword;
const passwordIssue = { path: ["password"], message: "passwordShort" };

/** Everything about a list except its wishes. Saving these never touches the wishes. */
export const listSettingsInput = z.object(settingsShape).refine(passwordLongEnough, passwordIssue);

/** A new list: settings plus its first wishes (the wizard). */
export const listInput = z
  .object({ ...settingsShape, items: z.array(itemInput).max(LIMITS.maxItems) })
  .refine(passwordLongEnough, passwordIssue);

export type ItemInput = z.input<typeof itemInput>;
export type ParsedItem = z.output<typeof itemInput>;
export type ListInput = z.input<typeof listInput>;
export type ListSettingsInput = z.input<typeof listSettingsInput>;
export type ParsedList = z.output<typeof listInput>;
