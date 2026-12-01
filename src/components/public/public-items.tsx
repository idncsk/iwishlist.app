"use client";
import { CalendarPlusIcon, CheckIcon, GiftIcon, Loader2Icon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { cancelReservation, reserveItem, unlockList, type ReserveError } from "@/app/actions/reservations";
import { AuthPanel } from "@/components/auth/auth-panel";
import { ItemCard, type ItemCardData } from "@/components/lists/item-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fmt, useI18n } from "@/i18n/client";
import type { SocialProvider } from "@/lib/auth-client";

export type PublicItemView = ItemCardData & {
  /** Total reserved units; null when hidden (owner with surprise mode). */
  reserved: number | null;
  mine: number;
};

type Props = {
  code: string;
  ownerFirstName: string;
  eventDate: string | null;
  items: PublicItemView[];
  /** Viewer may press "Reserve" (list active, viewer is not the owner). */
  canReserve: boolean;
  signedIn: boolean;
  needsUnlock: boolean;
  providers: SocialProvider[];
  inAppBrowser: boolean;
  /** Item to reserve right away after returning from sign-in (PRD SSO-2). */
  autoReserveId: string | null;
};

type SheetStep = { itemId: string; step: "password" | "signin" } | null;

export function PublicItems(props: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [sheet, setSheet] = useState<SheetStep>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [done, setDone] = useState<PublicItemView | null>(null);
  const [, startTransition] = useTransition();
  const autoRan = useRef(false);

  const errorMsg = (e: ReserveError) => t.list.errors[e] ?? t.common.somethingWentWrong;

  async function doReserve(itemId: string) {
    setBusyId(itemId);
    const res = await reserveItem(props.code, itemId);
    setBusyId(null);
    if (res.ok) {
      setSheet(null);
      setDone(props.items.find((i) => i.id === itemId) ?? null);
      startTransition(() => router.refresh());
      return;
    }
    if (res.error === "already") {
      setSheet(null);
      setDone(props.items.find((i) => i.id === itemId) ?? null);
      return;
    }
    if (res.error === "signin") return setSheet({ itemId, step: "signin" });
    if (res.error === "locked") return setSheet({ itemId, step: "password" });
    toast.error(errorMsg(res.error));
    startTransition(() => router.refresh());
  }

  function startReserve(itemId: string) {
    if (props.needsUnlock) return setSheet({ itemId, step: "password" });
    if (!props.signedIn) return setSheet({ itemId, step: "signin" });
    void doReserve(itemId);
  }

  // Back from OAuth / email verification with ?reserve=<id>: finish the job (SSO-2).
  useEffect(() => {
    if (!props.autoReserveId || autoRan.current) return;
    autoRan.current = true;
    router.replace(pathname, { scroll: false });
    const id = props.autoReserveId;
    // Deferred so the effect only kicks off the server action (no sync setState).
    if (props.canReserve && props.signedIn) queueMicrotask(() => void doReserve(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.autoReserveId]);

  async function cancel(itemId: string) {
    setBusyId(itemId);
    const res = await cancelReservation(props.code, itemId);
    setBusyId(null);
    if (res.ok) toast.success(t.list.canceled);
    else toast.error(errorMsg(res.error));
    startTransition(() => router.refresh());
  }

  return (
    <>
      <ul className="flex flex-col gap-2">
        {props.items.map((it, i) => {
          const hidden = it.reserved === null;
          const left = hidden ? it.quantity : Math.max(0, it.quantity - (it.reserved ?? 0));
          const full = !hidden && left === 0;
          const mine = it.mine > 0;
          let action: React.ReactNode = null;
          if (props.canReserve) {
            if (mine) {
              action = (
                <Button variant="ghost" size="sm" disabled={busyId === it.id} onClick={() => cancel(it.id)}>
                  {t.list.cancel}
                </Button>
              );
            } else if (!full) {
              action = (
                <Button size="sm" disabled={busyId !== null} onClick={() => startReserve(it.id)}>
                  {busyId === it.id ? <Loader2Icon className="animate-spin" /> : <GiftIcon />}
                  {t.list.reserve}
                </Button>
              );
            }
          }
          const status = mine ? (
            <span className="flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckIcon className="size-4" /> {t.list.reservedByYou}
            </span>
          ) : full ? (
            t.list.reserved
          ) : !hidden && it.quantity > 1 ? (
            fmt(t.list.left, { left, total: it.quantity })
          ) : undefined;

          return (
            <ItemCard
              key={it.id}
              anchorId={`item-${i + 1}`}
              item={it}
              t={t}
              reserved={full && !mine}
              status={status}
              action={action}
            />
          );
        })}
      </ul>

      <Sheet open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl px-5 pb-8">
          {sheet?.step === "password" && (
            <PasswordStep
              code={props.code}
              ownerFirstName={props.ownerFirstName}
              onUnlocked={() => {
                startTransition(() => router.refresh());
                if (props.signedIn) void doReserve(sheet.itemId);
                else setSheet({ itemId: sheet.itemId, step: "signin" });
              }}
            />
          )}
          {sheet?.step === "signin" && (
            <>
              <SheetHeader className="px-0">
                <SheetTitle className="text-xl">{t.list.sheetSignInTitle}</SheetTitle>
                <SheetDescription>{t.auth.reserveSubtitle}</SheetDescription>
              </SheetHeader>
              <AuthPanel
                providers={props.providers}
                inAppBrowser={props.inAppBrowser}
                callbackURL={`${pathname}?reserve=${encodeURIComponent(sheet.itemId)}`}
                onSignedIn={() => void doReserve(sheet.itemId)}
              />
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={done !== null} onOpenChange={(o) => !o && setDone(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="items-center text-center">
            <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <GiftIcon className="size-7" />
            </div>
            <DialogTitle className="text-xl">{t.list.doneTitle}</DialogTitle>
            <DialogDescription>
              <span className="block font-medium text-foreground">{done?.title}</span>
              {fmt(t.list.doneBody, { name: props.ownerFirstName })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            {props.eventDate && done && (
              <Button variant="outline" onClick={() => downloadReminder(done.title, props.ownerFirstName, props.eventDate!, t.list.reminderTitle)}>
                <CalendarPlusIcon /> {t.list.addReminder}
              </Button>
            )}
            <Button onClick={() => setDone(null)}>{t.list.gotIt}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PasswordStep({
  code,
  ownerFirstName,
  onUnlocked,
}: {
  code: string;
  ownerFirstName: string;
  onUnlocked: () => void;
}) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <>
      <SheetHeader className="px-0">
        <SheetTitle className="text-xl">{t.list.sheetPasswordTitle}</SheetTitle>
        <SheetDescription>{fmt(t.list.sheetPasswordBody, { name: ownerFirstName })}</SheetDescription>
      </SheetHeader>
      <UnlockForm
        code={code}
        submitLabel={t.list.continue}
        error={error}
        pending={pending}
        onSubmit={async (password) => {
          setPending(true);
          setError(null);
          const res = await unlockList(code, password);
          setPending(false);
          if (res.ok) onUnlocked();
          else setError(t.list.errors[res.error] ?? t.common.somethingWentWrong);
        }}
      />
    </>
  );
}

export function UnlockForm({
  submitLabel,
  error,
  pending,
  onSubmit,
}: {
  code: string;
  submitLabel: string;
  error: string | null;
  pending: boolean;
  onSubmit: (password: string) => void | Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit(String(new FormData(e.currentTarget).get("password") ?? ""));
      }}
    >
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor="list-unlock">{t.list.password}</FieldLabel>
        <Input
          id="list-unlock"
          name="password"
          autoComplete="off"
          autoCapitalize="off"
          required
          maxLength={64}
          aria-invalid={!!error}
          autoFocus
          className="h-11 text-base"
        />
        <FieldError>{error}</FieldError>
      </Field>
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <Loader2Icon className="animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}

/** All-day calendar event on the event date, with a reminder 3 days before (PRD RES-6). */
function downloadReminder(item: string, owner: string, date: string, template: string) {
  const d = date.replaceAll("-", "");
  const [y, m, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, day + 1)).toISOString().slice(0, 10).replaceAll("-", "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const title = esc(fmt(template, { name: owner, item }));
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//iwishlist//EN",
    "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@iwishlist`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${d}`,
    `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${title}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "TRIGGER:-P3D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "gift-reminder.ics" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
