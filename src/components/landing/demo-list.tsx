"use client";
import { CheckIcon, GiftIcon } from "lucide-react";
import { useState } from "react";
import { ItemCard } from "@/components/lists/item-card";
import { Button } from "@/components/ui/button";
import type { ItemType, Priority } from "@/db/schema";
import { fmt, useI18n } from "@/i18n/client";

/**
 * Interactive demo built from the real ItemCard (PRD LAND-2/3). Reserving only
 * changes local state; nothing is sent to the server.
 */
export function DemoList() {
  const { t } = useI18n();
  const d = t.landing;
  // Pre-reserve one item so visitors see the greyed-out state right away.
  const reserved = new Set([1]);
  const [mine, setMine] = useState<Set<number>>(() => new Set());
  const [note, setNote] = useState(false);

  return (
    <div className="flex flex-col gap-4 rounded-3xl border bg-background/70 p-4 shadow-sm backdrop-blur-md sm:p-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{fmt(t.list.byOwner, { name: d.demoOwner })}</p>
        <h3 className="text-2xl font-semibold tracking-tight">{d.demoName}</h3>
        <p className="text-sm text-muted-foreground">
          {t.occasions.birthday} · {d.demoDescription}
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {d.demoItems.map((it, i) => {
          const isMine = mine.has(i);
          const taken = reserved.has(i) && !isMine;
          return (
            <ItemCard
              key={i}
              t={t}
              item={{
                id: String(i),
                title: it.title,
                description: it.description,
                link: it.link,
                type: it.type as ItemType,
                priority: it.priority as Priority | null,
                quantity: 1,
              }}
              reserved={taken}
              status={
                isMine ? (
                  <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckIcon className="size-4" /> {t.list.reservedByYou}
                  </span>
                ) : taken ? (
                  t.list.reserved
                ) : undefined
              }
              action={
                isMine ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMine((s) => new Set([...s].filter((x) => x !== i)))}
                  >
                    {t.list.cancel}
                  </Button>
                ) : taken ? null : (
                  <Button
                    size="sm"
                    onClick={() => {
                      setMine((s) => new Set(s).add(i));
                      setNote(true);
                    }}
                  >
                    <GiftIcon /> {t.list.reserve}
                  </Button>
                )
              }
            />
          );
        })}
      </ul>
      <p role="status" className="min-h-5 text-center text-sm text-muted-foreground">
        {note ? d.demoReserved : d.demoHint}
      </p>
    </div>
  );
}
