import { ExternalLinkIcon } from "lucide-react";
import type { ItemType, Priority } from "@/db/schema";
import type { Dictionary } from "@/i18n/en";
import { cn } from "@/lib/utils";
import { DEFAULT_ITEM_VISUAL, ITEM_TYPE_VISUALS } from "@/lib/visuals";

export type ItemCardData = {
  id: string;
  title: string;
  description: string | null;
  link: string | null;
  priority: Priority | null;
  type: ItemType | null;
  quantity: number;
};

/** "https://www.martinus.sk/hobit" → "martinus.sk". */
export function hostOf(link: string) {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

/** Presentational item card shared by the owner view, public view and demo list. */
export function ItemCard({
  item,
  t,
  reserved = false,
  status,
  action,
  anchorId,
}: {
  item: ItemCardData;
  t: Dictionary;
  /** Fully reserved: greyed out (PRD RES-3). */
  reserved?: boolean;
  /** Small status text, e.g. "1 of 3 left" or "Reserved". */
  status?: React.ReactNode;
  action?: React.ReactNode;
  anchorId?: string;
}) {
  const visual = item.type ? ITEM_TYPE_VISUALS[item.type] : DEFAULT_ITEM_VISUAL;
  const Icon = visual.icon;
  return (
    <li
      id={anchorId}
      className={cn(
        "flex scroll-mt-20 gap-3 rounded-xl border bg-card p-4 transition target:ring-2 target:ring-primary/40",
        reserved && "bg-muted/40",
      )}
      data-reserved={reserved || undefined}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          reserved ? "bg-muted text-muted-foreground" : visual.tone,
        )}
        aria-hidden
      >
        <Icon className="size-5" />
      </span>
      {/* One-line wishes sit level with the icon (and the action button). */}
      <div className="flex min-h-10 min-w-0 flex-1 flex-col justify-center gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3 className={cn("font-medium", reserved && "text-muted-foreground line-through decoration-1")}>
            {item.title}
          </h3>
          {item.quantity > 1 && <span className="text-sm text-muted-foreground">× {item.quantity}</span>}
          {item.priority === "must" && !reserved && (
            <span className="rounded-sm bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
              {t.priorities.must}
            </span>
          )}
          {item.priority && item.priority !== "must" && !reserved && (
            <span className="rounded-sm bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {t.priorities[item.priority]}
            </span>
          )}
        </div>
        {item.description && (
          <p className={cn("text-sm whitespace-pre-line text-muted-foreground", reserved && "opacity-70")}>
            {item.description}
          </p>
        )}
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <ExternalLinkIcon className="size-3.5" aria-hidden />
            {hostOf(item.link)}
          </a>
        )}
        {status && <div className="text-sm text-muted-foreground">{status}</div>}
      </div>
      {action && <div className="flex h-10 shrink-0 items-center">{action}</div>}
    </li>
  );
}
