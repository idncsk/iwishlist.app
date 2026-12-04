"use client";
import { ArrowLeftIcon, CheckIcon, GlobeIcon, KeyRoundIcon, Loader2Icon, LockIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createList, updateListSettings } from "@/app/actions/lists";
import { WishEditor, type Wish, type WishEditorHandle } from "@/components/lists/wish-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ACCESS_LEVELS, OCCASIONS, type AccessLevel } from "@/db/schema";
import { useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import { LIMITS, listInput, listSettingsInput, type ListInput, type ListSettingsInput } from "@/lib/lists/validation";
import { cn } from "@/lib/utils";

/** Everything about the list except its wishes. */
type Settings = ListSettingsInput;

export type ListEditorProps =
  | { mode: "create" }
  | { mode: "edit"; listId: string; hasPassword: boolean; initial: Settings; items: Wish[] };

const STEPS = ["basics", "items"] as const;
type Step = (typeof STEPS)[number];

const ACCESS_ICONS: Record<AccessLevel, typeof GlobeIcon> = { public: GlobeIcon, protected: KeyRoundIcon, private: LockIcon };

const NEW_LIST: Settings = {
  name: "",
  description: "",
  occasion: null,
  eventDate: "",
  accessLevel: "public",
  password: "",
  spoilerProtection: true,
  autoFulfil: false,
};

/** A new list is sent with its wishes; afterwards each wish is saved on its own. */
function toPayload(settings: Settings, items: Wish[]): ListInput {
  return { ...settings, items: items.map(({ key: _k, reserved: _r, ...it }) => it) };
}

function errorText(t: Dictionary, key: string | undefined) {
  if (!key) return undefined;
  return (t.editor.errors as Record<string, string>)[key] ?? t.common.somethingWentWrong;
}

/**
 * Create: two steps (settings, then wishes); the list and its
 * wishes are saved together at the end.
 * Edit: wishes are saved one by one as they change (see WishEditor); the
 * settings have their own Save button, which never touches wishes.
 */
export function ListEditor(props: ListEditorProps) {
  const { t } = useI18n();
  const router = useRouter();
  const isCreate = props.mode === "create";
  const [state, setState] = useState<Settings>(props.mode === "edit" ? props.initial : NEW_LIST);
  const [items, setItems] = useState<Wish[]>(props.mode === "edit" ? props.items : []);
  const [step, setStep] = useState<Step>("basics");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const accessDetails = useRef<HTMLDetailsElement>(null);
  const wishes = useRef<WishEditorHandle>(null);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setState((s) => ({ ...s, [k]: v }));

  // The wishes as of right now, for handlers that continue after a wish was just saved.
  const latestItems = useRef(items);
  function updateItems(update: (items: Wish[]) => Wish[]) {
    latestItems.current = update(latestItems.current);
    setItems(latestItems.current);
    setErrors(({ items: _fixed, ...rest }) => rest);
  }

  // Unsaved work: the settings when editing, anything typed when creating.
  const [savedSettings] = useState(() => (props.mode === "edit" ? JSON.stringify(props.initial) : null));
  const dirty = useMemo(
    () => (savedSettings ? JSON.stringify(state) !== savedSettings : state.name.trim() !== "" || items.length > 0),
    [savedSettings, state, items],
  );

  // Warn before closing or reloading the tab with unsaved work.
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (!dirty || submitted) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, submitted]);

  /** A wish still open in its form is saved first; false when it can't be (it then shows why). */
  const saveOpenWishes = async () => !wishes.current || (await wishes.current.flush());

  function validate(scope: Step | "all"): Record<string, string> {
    const next: Record<string, string> = {};
    const parsed = isCreate
      ? listInput.safeParse(toPayload(state, latestItems.current))
      : listSettingsInput.safeParse(state);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        // Wishes are checked when they are added; anything left is shown on the step.
        const key = issue.path[0] === "items" ? "items" : issue.path.join(".");
        next[key] ??= issue.message;
      }
    }
    if (isCreate && latestItems.current.length === 0) next.items = "noItems";
    if (state.accessLevel !== "public" && !state.password && !(props.mode === "edit" && props.hasPassword)) {
      next.password = "passwordRequired";
    }

    const inScope = (k: string) =>
      scope === "all" ||
      (scope === "basics" && k !== "items") ||
      (scope === "items" && k === "items");
    const scoped = Object.fromEntries(Object.entries(next).filter(([k]) => inScope(k)));
    if (scoped.password && accessDetails.current) accessDetails.current.open = true;
    setErrors(scoped);
    if (Object.keys(scoped).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    }
    return scoped;
  }

  async function submit() {
    if (pending || !(await saveOpenWishes())) return;
    const found = validate("all");
    if (Object.keys(found).length) {
      // Jump to the first step with an error in wizard mode.
      if (isCreate) {
        if (Object.keys(found).some((k) => k !== "items")) setStep("basics");
        else if ("items" in found) setStep("items");
      }
      return;
    }
    setPending(true);
    const res = await (
      props.mode === "edit" ? updateListSettings(props.listId, state) : createList(toPayload(state, latestItems.current))
    ).catch(() => ({ ok: false as const, error: "failed", field: undefined }));
    if (!res.ok) {
      setPending(false);
      setErrors({ [res.field ?? "form"]: res.error });
      toast.error(errorText(t, res.error));
      return;
    }
    setSubmitted(true);
    if (isCreate) {
      router.push(`/lists/${res.id}?created=1`);
    } else {
      toast.success(t.editor.saved);
      router.push(`/lists/${res.id}`);
      router.refresh();
    }
  }

  async function goTo(target: Step) {
    // Leaving the wishes step takes the form away: keep what was typed in it.
    if (step === "items" && !(await saveOpenWishes())) return;
    if (STEPS.indexOf(target) > STEPS.indexOf(step) && Object.keys(validate(step)).length) return;
    setErrors({});
    setStep(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const basics = (
    <section className="flex flex-col gap-5" aria-labelledby="sec-basics">
      {!isCreate && (
        <h2 id="sec-basics" className="text-lg font-semibold">
          {t.editor.settingsTitle}
        </h2>
      )}
      <Field data-invalid={!!errors.name}>
        <FieldLabel htmlFor="name">{t.editor.name}</FieldLabel>
        <Input
          id="name"
          value={state.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder={t.editor.namePlaceholder}
          maxLength={LIMITS.name}
          aria-invalid={!!errors.name}
          autoFocus={isCreate}
          className="h-11 text-base"
        />
        <FieldError>{errorText(t, errors.name)}</FieldError>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="occasion">{t.editor.occasion}</FieldLabel>
          <Select
            value={state.occasion ?? "none"}
            onValueChange={(v) => set("occasion", v === "none" ? null : (v as Settings["occasion"]))}
          >
            <SelectTrigger id="occasion" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t.editor.occasionNone}</SelectItem>
              {OCCASIONS.map((o) => (
                <SelectItem key={o} value={o}>
                  {t.occasions[o]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={!!errors.eventDate}>
          <FieldLabel htmlFor="eventDate">{t.editor.eventDate}</FieldLabel>
          <Input
            id="eventDate"
            type="date"
            value={state.eventDate ?? ""}
            onChange={(e) => set("eventDate", e.target.value)}
            aria-invalid={!!errors.eventDate}
          />
          <FieldDescription>{t.editor.eventDateHint}</FieldDescription>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="description">{t.editor.description}</FieldLabel>
        <Textarea
          id="description"
          value={state.description ?? ""}
          onChange={(e) => set("description", e.target.value)}
          placeholder={t.editor.descriptionPlaceholder}
          maxLength={LIMITS.description}
          rows={3}
        />
      </Field>
    </section>
  );

  const access = (
    <section className="flex flex-col gap-5" aria-labelledby="sec-access">
      <h2 id="sec-access" className="text-lg font-semibold">
        {t.editor.accessTitle}
      </h2>
      <RadioGroup
        value={state.accessLevel}
        onValueChange={(v) => set("accessLevel", v as AccessLevel)}
        className="gap-2"
      >
        {ACCESS_LEVELS.map((level) => {
          const Icon = ACCESS_ICONS[level];
          return (
            <label
              key={level}
              htmlFor={`access-${level}`}
              className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-muted/50"
            >
              <RadioGroupItem id={`access-${level}`} value={level} className="mt-0.5" />
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">{t.access[level]}</span>
                <span className="text-sm text-muted-foreground">{t.access[`${level}Hint`]}</span>
              </span>
            </label>
          );
        })}
      </RadioGroup>

      {state.accessLevel !== "public" && (
        <Field data-invalid={!!errors.password}>
          <FieldLabel htmlFor="list-password">{t.editor.password}</FieldLabel>
          <Input
            id="list-password"
            type="text"
            autoComplete="off"
            value={state.password ?? ""}
            onChange={(e) => set("password", e.target.value)}
            maxLength={LIMITS.password}
            aria-invalid={!!errors.password}
          />
          <FieldDescription>
            {props.mode === "edit" && props.hasPassword ? t.editor.passwordKeep : t.editor.passwordHint}
          </FieldDescription>
          <FieldError>{errorText(t, errors.password)}</FieldError>
        </Field>
      )}

      <div className="flex flex-col gap-4 rounded-lg border p-4">
        <label className="flex items-start justify-between gap-4">
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{t.editor.spoiler}</span>
            <span className="text-sm text-muted-foreground">{t.editor.spoilerHint}</span>
          </span>
          <Switch checked={state.spoilerProtection} onCheckedChange={(v) => set("spoilerProtection", v)} />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span className="font-medium">{t.editor.autoFulfil}</span>
          <Switch checked={state.autoFulfil} onCheckedChange={(v) => set("autoFulfil", v)} />
        </label>
      </div>
    </section>
  );

  const wishList = (
    <WishEditor
      ref={wishes}
      listId={props.mode === "edit" ? props.listId : undefined}
      items={items}
      onUpdate={updateItems}
      startOpen={isCreate}
    />
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreate && step === "basics") void goTo("items");
    else void submit();
  };

  if (props.mode === "edit") {
    return (
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            className="-ml-2.5 self-start text-muted-foreground"
            onClick={async () => {
              if (await saveOpenWishes()) router.push(`/lists/${props.listId}`);
            }}
          >
            <ArrowLeftIcon /> {t.editor.backToList}
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">{t.editor.editTitle}</h1>
        </div>

        <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
          {basics}
          {access}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" disabled={pending}>
              {pending && <Loader2Icon className="size-4 animate-spin" />}
              {t.editor.save}
            </Button>
            <p role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
              {dirty ? (
                <>
                  <span className="size-2 rounded-full bg-amber-500" aria-hidden />
                  {t.editor.unsaved}
                </>
              ) : (
                <>
                  <CheckIcon className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  {t.editor.allSaved}
                </>
              )}
            </p>
          </div>
        </form>

        <section className="flex flex-col gap-4" aria-labelledby="sec-items">
          <div>
            <h2 id="sec-items" className="text-lg font-semibold">
              {t.editor.stepItems}
            </h2>
            <p className="text-sm text-muted-foreground">{t.editor.itemsAutoSaved}</p>
          </div>
          {wishList}
        </section>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
    <ol className="flex items-center gap-2 text-sm" aria-label="Steps">
      {STEPS.map((s, i) => {
        const label = { basics: t.editor.stepBasics, items: t.editor.stepItems }[s];
        const idx = STEPS.indexOf(step);
        return (
          <li key={s} className="flex flex-1 flex-col gap-1.5" aria-current={s === step ? "step" : undefined}>
            <span className={cn("h-1 rounded-full bg-muted", i <= idx && "bg-primary")} />
            <span className={cn("text-muted-foreground", s === step && "font-medium text-foreground")}>
              {i + 1}. {label}
            </span>
          </li>
        );
      })}
    </ol>

      {step === "basics" && (
        <>
          {basics}
          <details ref={accessDetails} className="rounded-lg border bg-card">
            <summary className="cursor-pointer p-4 text-sm font-medium">
              {t.editor.stepAccess} · {t.access[state.accessLevel ?? "public"]}
            </summary>
            <div className="border-t p-4">{access}</div>
          </details>
        </>
      )}

      {step === "items" && (
        <section className="flex flex-col gap-4" aria-labelledby="sec-items">
          <div>
            <h2 id="sec-items" className="text-lg font-semibold">
              {t.editor.itemsTitle}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.editor.itemsHint} {t.editor.itemEnterHint}
            </p>
            <p className="text-sm text-muted-foreground">{t.editor.itemsSaveHint}</p>
          </div>
          {errors.items && (
            <p role="alert" className="text-sm text-destructive">
              {errorText(t, errors.items)}
            </p>
          )}
          {wishList}
        </section>
      )}


      {/* Always in reach: no scrolling past a long list of wishes to continue. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur">
        {step !== "basics" && (
          <Button type="button" variant="outline" size="lg" onClick={() => void goTo(STEPS[STEPS.indexOf(step) - 1])}>
            {t.editor.back}
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1 sm:flex-none" disabled={pending}>
          {pending && <Loader2Icon className="size-4 animate-spin" />}
          {step === "items" ? t.editor.create : t.editor.next}
        </Button>
      </div>
    </form>
  );
}
