"use client";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  GlobeIcon,
  GripVerticalIcon,
  KeyRoundIcon,
  Loader2Icon,
  LockIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createList, updateList } from "@/app/actions/lists";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ACCESS_LEVELS, ITEM_TYPES, OCCASIONS, PRIORITIES, type AccessLevel } from "@/db/schema";
import { useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import { LIMITS, listInput, normalizeLink, type ItemInput, type ListInput } from "@/lib/lists/validation";
import { DEFAULT_ITEM_VISUAL, ITEM_TYPE_VISUALS } from "@/lib/visuals";
import { cn } from "@/lib/utils";

type EditorItem = Omit<ItemInput, "quantity"> & { quantity: number; key: string; reserved?: number };
type EditorState = Omit<ListInput, "items"> & { items: EditorItem[] };

export type ListEditorProps =
  | { mode: "create"; initial?: undefined; listId?: undefined; hasPassword?: undefined }
  | { mode: "edit"; initial: EditorState; listId: string; hasPassword: boolean };

const STEPS = ["basics", "items", "access"] as const;
type Step = (typeof STEPS)[number];

let keySeq = 0;
const newKey = () => `n${++keySeq}`;
const emptyItem = (): EditorItem => ({ key: newKey(), title: "", quantity: 1 });

const ACCESS_ICONS: Record<AccessLevel, typeof GlobeIcon> = { public: GlobeIcon, protected: KeyRoundIcon, private: LockIcon };

/** What gets sent to the server. Items without a title are dropped (empty rows are normal while typing). */
function toPayload(state: EditorState): ListInput {
  const items = state.items
    .filter((it) => it.title.trim() !== "")
    .map(({ key: _k, reserved: _r, ...it }) => it);
  return { ...state, items };
}

/** The fields of an item that are saved, normalised so "" and null compare equal. */
function itemFingerprint(it: EditorItem) {
  return JSON.stringify([it.title.trim(), it.description || "", it.link || "", it.priority ?? null, it.type ?? null, it.quantity]);
}

function errorText(t: Dictionary, key: string | undefined) {
  if (!key) return undefined;
  return (t.editor.errors as Record<string, string>)[key] ?? t.common.somethingWentWrong;
}

export function ListEditor(props: ListEditorProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, setState] = useState<EditorState>(
    props.initial ?? {
      name: "",
      description: "",
      occasion: null,
      eventDate: "",
      accessLevel: "public",
      password: "",
      spoilerProtection: true,
      autoFulfil: false,
      items: [emptyItem()],
    },
  );
  const [step, setStep] = useState<Step>("basics");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const isCreate = props.mode === "create";
  const set = <K extends keyof EditorState>(k: K, v: EditorState[K]) => setState((s) => ({ ...s, [k]: v }));
  const setItem = (key: string, patch: Partial<EditorItem>) =>
    setState((s) => ({ ...s, items: s.items.map((it) => (it.key === key ? { ...it, ...patch } : it)) }));

  const payload = () => toPayload(state);

  // Save state: what the server has (edit mode) vs. what is on screen.
  const [saved] = useState(() =>
    props.initial
      ? {
          list: JSON.stringify(toPayload(props.initial)),
          items: new Map(props.initial.items.map((it) => [it.id, itemFingerprint(it)])),
        }
      : null,
  );
  const dirty = useMemo(
    () =>
      saved
        ? JSON.stringify(toPayload(state)) !== saved.list
        : state.name.trim() !== "" || state.items.some((it) => it.title.trim() !== ""),
    [saved, state],
  );
  /** New or changed wishes that are not on the server yet (edit mode only). */
  const itemUnsaved = (it: EditorItem) =>
    !!saved && it.title.trim() !== "" && (!it.id || saved.items.get(it.id) !== itemFingerprint(it));

  // Warn before closing or reloading the tab with unsaved work.
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => {
    if (!dirty || submitted) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, submitted]);

  /** Enter in a filled-in wish title starts the next wish (at the top, like the button). */
  function nextItem(key: string) {
    if (!state.items.find((it) => it.key === key)?.title.trim()) return;
    addItem();
  }

  // Drag and drop: by the grip handle (mouse, touch) or keyboard (Space, arrows).
  const dndId = useId(); // stable ids for server and client render (no hydration mismatch)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    setState((s) => {
      const from = s.items.findIndex((it) => it.key === active.id);
      const to = s.items.findIndex((it) => it.key === over.id);
      return { ...s, items: arrayMove(s.items, from, to) };
    });
  }

  /** New wishes go to the top, right under the "Add a wish" button: no scrolling. */
  function addItem() {
    const top = state.items[0];
    // Reuse an empty wish already waiting at the top instead of stacking blanks.
    const item = top && !top.title.trim() ? top : emptyItem();
    if (item !== top) {
      if (state.items.length >= LIMITS.maxItems) return;
      setState((s) => ({ ...s, items: [item, ...s.items] }));
    }
    requestAnimationFrame(() => document.getElementById(`item-${item.key}-title`)?.focus());
  }

  function validate(scope: Step | "all"): boolean {
    const next: Record<string, string> = {};
    const p = payload();
    const parsed = listInput.safeParse(p);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        // Map item index back to the editor row (empty rows were filtered out).
        const m = path.match(/^items\.(\d+)\.(\w+)/);
        if (m) {
          const filled = state.items.filter((it) => it.title.trim() !== "");
          const row = filled[Number(m[1])];
          if (row) next[`item.${row.key}.${m[2]}`] = issue.message;
        } else next[path] = issue.message;
      }
    }
    if (p.items.length === 0) next.items = "noItems";
    if (p.accessLevel !== "public" && !p.password && !(props.mode === "edit" && props.hasPassword)) {
      next.password = "passwordRequired";
    }

    const inScope = (k: string) =>
      scope === "all" ||
      (scope === "basics" && ["name", "description", "occasion", "eventDate"].includes(k)) ||
      (scope === "items" && (k === "items" || k.startsWith("item."))) ||
      (scope === "access" && ["password", "accessLevel"].includes(k));
    const scoped = Object.fromEntries(Object.entries(next).filter(([k]) => inScope(k)));
    setErrors(scoped);
    if (Object.keys(scoped).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
    }
    return Object.keys(scoped).length === 0;
  }

  async function submit() {
    if (!validate("all")) {
      // Jump to the first step with an error in wizard mode.
      if (isCreate) {
        const p = payload();
        if (!p.name.trim()) setStep("basics");
        else if (p.items.length === 0 || Object.keys(errors).some((k) => k.startsWith("item"))) setStep("items");
      }
      return;
    }
    setPending(true);
    const res = isCreate ? await createList(payload()) : await updateList(props.listId, payload());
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

  function goNext() {
    if (!validate(step)) return;
    setStep(STEPS[STEPS.indexOf(step) + 1]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const show = (s: Step) => !isCreate || step === s;
  const filledCount = state.items.filter((it) => it.title.trim()).length;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (isCreate && step !== "access") goNext();
        else void submit();
      }}
      className="flex flex-col gap-8"
    >
      {isCreate && (
        <ol className="flex items-center gap-2 text-sm" aria-label="Steps">
          {STEPS.map((s, i) => {
            const label = { basics: t.editor.stepBasics, items: t.editor.stepItems, access: t.editor.stepAccess }[s];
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
      )}

      {show("basics") && (
        <section className="flex flex-col gap-5" aria-labelledby="sec-basics">
          {!isCreate && (
            <h2 id="sec-basics" className="text-lg font-semibold">
              {t.editor.stepBasics}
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
                onValueChange={(v) => set("occasion", v === "none" ? null : (v as EditorState["occasion"]))}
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
      )}

      {show("items") && (
        <section className="flex flex-col gap-4" aria-labelledby="sec-items">
          <div>
            <h2 id="sec-items" className="text-lg font-semibold">
              {t.editor.itemsTitle}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.editor.itemsHint} {t.editor.itemEnterHint}
            </p>
            {isCreate && <p className="text-sm text-muted-foreground">{t.editor.itemsSaveHint}</p>}
          </div>
          {state.items.length < LIMITS.maxItems && (
            <Button
              type="button"
              variant="outline"
              className="h-11 border-dashed"
              onClick={addItem}
            >
              <PlusIcon /> {t.editor.addItem}
            </Button>
          )}
          {errors.items && (
            <p role="alert" className="text-sm text-destructive">
              {errorText(t, errors.items)}
            </p>
          )}
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={onDragEnd}
          >
            <SortableContext items={state.items.map((it) => it.key)} strategy={verticalListSortingStrategy}>
              <ol className="flex flex-col gap-3">
                {state.items.map((it, i) => (
                  <ItemRow
                    key={it.key}
                    item={it}
                    index={i}
                    count={state.items.length}
                    errors={errors}
                    unsaved={itemUnsaved(it)}
                    onChange={(patch) => setItem(it.key, patch)}
                    onEnter={() => nextItem(it.key)}
                    onMove={(dir) =>
                      setState((s) => {
                        const items = [...s.items];
                        const j = i + dir;
                        [items[i], items[j]] = [items[j], items[i]];
                        return { ...s, items };
                      })
                    }
                    onRemove={() => {
                      if (it.reserved && !window.confirm(t.editor.removeReservedWarning)) return;
                      setState((s) => ({ ...s, items: s.items.filter((x) => x.key !== it.key) }));
                    }}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
          {filledCount > LIMITS.softItems && (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {t.editor.itemsSoftLimit}
            </p>
          )}
        </section>
      )}

      {show("access") && (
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
      )}

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        {isCreate && step !== "basics" && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setStep(STEPS[STEPS.indexOf(step) - 1])}
          >
            {t.editor.back}
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1 sm:flex-none" disabled={pending}>
          {pending && <Loader2Icon className="size-4 animate-spin" />}
          {isCreate ? (step === "access" ? t.editor.create : t.editor.next) : t.editor.save}
        </Button>
        {!isCreate && (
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
        )}
      </div>
    </form>
  );
}

function ItemRow({
  item,
  index,
  count,
  errors,
  unsaved,
  onChange,
  onEnter,
  onMove,
  onRemove,
}: {
  item: EditorItem;
  index: number;
  count: number;
  errors: Record<string, string>;
  unsaved: boolean;
  onChange: (patch: Partial<EditorItem>) => void;
  onEnter: () => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { t } = useI18n();
  const hasDetails = !!(item.description || item.link || item.priority || item.type || item.quantity > 1);
  const [open, setOpen] = useState(hasDetails);
  const visual = item.type ? ITEM_TYPE_VISUALS[item.type] : DEFAULT_ITEM_VISUAL;
  const Icon = visual.icon;
  const err = (f: string) => errors[`item.${item.key}.${f}`];
  const id = (f: string) => `item-${item.key}-${f}`;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.key,
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "rounded-xl border bg-card p-3",
        unsaved && "border-l-4 border-l-amber-500",
        isDragging && "relative z-10 shadow-lg ring-2 ring-primary/40",
      )}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t.editor.dragHandle}
          className="-ml-1 flex h-10 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-4" aria-hidden />
        </button>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", visual.tone)} aria-hidden>
          <Icon className="size-4" />
        </span>
        <Input
          id={id("title")}
          aria-label={t.editor.itemTitle}
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault(); // not "submit the form": add or go to the next wish
            onEnter();
          }}
          enterKeyHint="next"
          placeholder={t.editor.itemTitlePlaceholder}
          maxLength={LIMITS.itemTitle}
          aria-invalid={!!err("title")}
          className="h-10 flex-1"
        />
        {unsaved && (
          <span className="hidden shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 sm:inline dark:bg-amber-950 dark:text-amber-200">
            {t.editor.itemUnsaved}
          </span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-expanded={open}
          aria-controls={id("details")}
          aria-label={t.editor.itemDetails}
          onClick={() => setOpen((v) => !v)}
        >
          <ChevronDownIcon className={cn("transition", open && "rotate-180")} />
        </Button>
      </div>

      {open && (
        <div id={id("details")} className="mt-3 flex flex-col gap-4 border-t pt-3">
          <Field>
            <FieldLabel htmlFor={id("description")}>{t.editor.itemDescription}</FieldLabel>
            <Textarea
              id={id("description")}
              value={item.description ?? ""}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder={t.editor.itemDescriptionPlaceholder}
              maxLength={LIMITS.itemDescription}
              rows={2}
            />
          </Field>
          <Field data-invalid={!!err("link")}>
            <FieldLabel htmlFor={id("link")}>{t.editor.itemLink}</FieldLabel>
            <Input
              id={id("link")}
              type="url"
              inputMode="url"
              value={item.link ?? ""}
              onChange={(e) => onChange({ link: e.target.value })}
              onBlur={() => item.link && onChange({ link: normalizeLink(item.link) })}
              placeholder={t.editor.itemLinkPlaceholder}
              maxLength={LIMITS.link}
              aria-invalid={!!err("link")}
            />
            <FieldError>{errorText(t, err("link"))}</FieldError>
          </Field>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t.editor.itemType}</legend>
            <div className="flex flex-wrap gap-2">
              {ITEM_TYPES.map((type) => {
                const v = ITEM_TYPE_VISUALS[type];
                const TIcon = v.icon;
                const selected = item.type === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChange({ type: selected ? null : type })}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition",
                      selected ? cn(v.tone, "border-transparent") : "hover:bg-muted",
                    )}
                  >
                    <TIcon className="size-3.5" aria-hidden />
                    {t.itemTypes[type]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={id("priority")}>{t.editor.itemPriority}</FieldLabel>
              <Select
                value={item.priority ?? "none"}
                onValueChange={(v) => onChange({ priority: v === "none" ? null : (v as EditorItem["priority"]) })}
              >
                <SelectTrigger id={id("priority")} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t.editor.none}</SelectItem>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {t.priorities[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor={id("quantity")}>{t.editor.itemQuantity}</FieldLabel>
              <Input
                id={id("quantity")}
                type="number"
                inputMode="numeric"
                min={1}
                max={LIMITS.maxQuantity}
                value={item.quantity}
                onChange={(e) => onChange({ quantity: Math.max(1, Math.min(LIMITS.maxQuantity, Number(e.target.value) || 1)) })}
              />
              <FieldDescription>{t.editor.itemQuantityHint}</FieldDescription>
            </Field>
          </div>

          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="sm" disabled={index === 0} onClick={() => onMove(-1)}>
              <ArrowUpIcon /> <span className="sr-only sm:not-sr-only">{t.editor.moveUp}</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" disabled={index === count - 1} onClick={() => onMove(1)}>
              <ArrowDownIcon /> <span className="sr-only sm:not-sr-only">{t.editor.moveDown}</span>
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={onRemove}>
              <Trash2Icon /> {t.editor.remove}
            </Button>
            {/* Confirming action last, on the right. */}
            <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => setOpen(false)}>
              <CheckIcon /> {t.editor.itemDone}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
