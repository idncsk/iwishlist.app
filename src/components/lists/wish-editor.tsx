"use client";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CheckIcon, ChevronDownIcon, GripVerticalIcon, Loader2Icon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { toast } from "sonner";
import { addItem, removeItem, reorderItems, updateItem } from "@/app/actions/lists";
import { hostOf } from "@/components/lists/item-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ITEM_TYPES, PRIORITIES, type ItemType, type Priority } from "@/db/schema";
import { useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import { fmt } from "@/i18n/fmt";
import { itemInput, LIMITS, normalizeLink, type ParsedItem } from "@/lib/lists/validation";
import { cn } from "@/lib/utils";
import { DEFAULT_ITEM_VISUAL, ITEM_TYPE_VISUALS } from "@/lib/visuals";

export type Wish = {
  /** React and drag-and-drop key: the item id once the wish is on the server. */
  key: string;
  id?: string;
  title: string;
  description: string | null;
  link: string | null;
  priority: Priority | null;
  type: ItemType | null;
  quantity: number;
  /** Reserved quantity, only when the owner may know it (surprise mode off). */
  reserved?: number;
};

export type WishEditorHandle = {
  /** Saves wishes still open in a form. False when one of them can't be saved (it stays open). */
  flush(): Promise<boolean>;
};

type Draft = Pick<Wish, "title" | "priority" | "type" | "quantity"> & { description: string; link: string };
type Result = { ok: true } | { ok: false; error: string; field?: string };
type FormHandle = { dirty: boolean; commit: () => Promise<boolean> };
type Register = (key: string, form: FormHandle | null) => void;

const EMPTY: Draft = { title: "", description: "", link: "", priority: null, type: null, quantity: 1 };
const toDraft = (w: Wish): Draft => ({
  title: w.title,
  description: w.description ?? "",
  link: w.link ?? "",
  priority: w.priority,
  type: w.type,
  quantity: w.quantity,
});
const fingerprint = (d: Draft) => JSON.stringify([d.title.trim(), d.description.trim(), d.link.trim(), d.priority, d.type, d.quantity]);

let keySeq = 0;
const newKey = () => `n${++keySeq}`;

function errorText(t: Dictionary, key: string | undefined) {
  if (!key) return undefined;
  return (t.editor.errors as Record<string, string>)[key] ?? t.common.somethingWentWrong;
}

/** A failed request (offline, signed out) must not lose what was typed: report it like any other error. */
async function attempt<T extends Result>(action: () => Promise<T>): Promise<T | { ok: false; error: string; field?: string }> {
  try {
    return await action();
  } catch {
    return { ok: false, error: "failed" };
  }
}

/**
 * The wishes of a list. "Add a wish" turns into a form; Enter or Save puts the
 * wish on the list as a line right below and brings the button back.
 *
 * With `listId` every change (add, edit, remove, reorder) is saved to the
 * server at once. Without it (a list that is still being created) the wishes
 * are kept by the parent and saved with the list.
 */
export function WishEditor({
  listId,
  items,
  onUpdate,
  startOpen = false,
  ref,
}: {
  listId?: string;
  items: Wish[];
  /** Always a function of the latest list: saves that finish out of order can't undo each other. */
  onUpdate: (update: (items: Wish[]) => Wish[]) => void;
  /** Open the form straight away while there are no wishes yet. */
  startOpen?: boolean;
  ref?: Ref<WishEditorHandle>;
}) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(startOpen && items.length === 0);
  const [confirm, setConfirm] = useState<{ wish: Wish; open: boolean } | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [focusAdd, setFocusAdd] = useState(0);

  // Open forms, so that leaving the page or the step can save them first.
  const forms = useRef(new Map<string, FormHandle>());
  const register = useCallback<Register>((key, form) => {
    if (form) forms.current.set(key, form);
    else forms.current.delete(key);
  }, []);
  useImperativeHandle(
    ref,
    () => ({
      async flush() {
        for (const form of [...forms.current.values()]) {
          if (form.dirty && !(await form.commit())) return false;
        }
        return true;
      },
    }),
    [],
  );
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if ([...forms.current.values()].some((f) => f.dirty)) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // After a wish is added the button is back and focused: Enter starts the next one.
  useEffect(() => {
    if (focusAdd) addButton.current?.focus();
  }, [focusAdd]);

  async function add(data: ParsedItem): Promise<Result> {
    if (listId) {
      const res = await attempt(() => addItem(listId, data));
      if (!res.ok) return res;
      onUpdate((xs) => [{ ...res.item, key: res.item.id }, ...xs]);
    } else {
      onUpdate((xs) => [{ ...data, id: undefined, key: newKey() }, ...xs]);
    }
    setAdding(false);
    setFocusAdd((n) => n + 1);
    return { ok: true };
  }

  async function update(wish: Wish, data: ParsedItem): Promise<Result> {
    let saved = data;
    if (listId && wish.id) {
      const id = wish.id;
      const res = await attempt(() => updateItem(listId, id, data));
      if (!res.ok) return res;
      saved = res.item;
    }
    onUpdate((xs) => xs.map((x) => (x.key === wish.key ? { ...x, ...saved, id: wish.id } : x)));
    return { ok: true };
  }

  async function remove(wish: Wish) {
    if (listId && wish.id) {
      const id = wish.id;
      const res = await attempt(() => removeItem(listId, id));
      if (!res.ok) {
        toast.error(errorText(t, res.error));
        return;
      }
    }
    onUpdate((xs) => xs.filter((x) => x.key !== wish.key));
  }

  /** Saved lists ask first: the wish is deleted at once and givers who reserved it get an email. */
  function askRemove(wish: Wish) {
    if (listId && wish.id) setConfirm({ wish, open: true });
    else void remove(wish);
  }

  // Drag and drop: by the grip handle (mouse, touch) or keyboard (Space, arrows).
  const dndId = useId(); // stable ids for server and client render (no hydration mismatch)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((it) => it.key === active.id);
    const to = items.findIndex((it) => it.key === over.id);
    if (from < 0 || to < 0) return;
    const before = items.map((it) => it.key);
    const after = arrayMove(items, from, to);
    const inOrder = (keys: string[]) => (xs: Wish[]) =>
      // Wishes that are not in `keys` (added meanwhile) stay first, where new wishes go.
      [...xs].sort((a, b) => keys.indexOf(a.key) - keys.indexOf(b.key));
    onUpdate(inOrder(after.map((it) => it.key)));
    if (!listId) return;
    const ids = after.flatMap((it) => (it.id ? [it.id] : []));
    void attempt(() => reorderItems(listId, ids)).then((res) => {
      if (res.ok) return;
      onUpdate(inOrder(before)); // show what is actually saved
      toast.error(errorText(t, res.error));
    });
  }

  const full = items.length >= LIMITS.maxItems;

  return (
    <div className="flex flex-col gap-3">
      {adding ? (
        <div className="rounded-lg border bg-card p-3">
          <ItemForm formKey="new" onSave={add} onCancel={() => setAdding(false)} register={register} />
        </div>
      ) : full ? (
        <p className="text-sm text-muted-foreground">{t.editor.errors.tooManyItems}</p>
      ) : (
        <Button ref={addButton} type="button" variant="outline" className="h-11 border-dashed" onClick={() => setAdding(true)}>
          <PlusIcon /> {t.editor.addItem}
        </Button>
      )}

      {items.length > 0 ? (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={items.map((it) => it.key)} strategy={verticalListSortingStrategy}>
            <ol className="divide-y rounded-lg border bg-card">
              {items.map((it) => (
                <WishRow
                  key={it.key}
                  wish={it}
                  onSave={(data) => update(it, data)}
                  onRemove={() => askRemove(it)}
                  register={register}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        !adding && <p className="text-sm text-muted-foreground">{t.editor.itemsEmpty}</p>
      )}

      {items.length > LIMITS.softItems && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {t.editor.itemsSoftLimit}
        </p>
      )}

      <AlertDialog open={!!confirm?.open} onOpenChange={(open) => setConfirm((c) => c && { ...c, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.editor.removeTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.wish.reserved ? `${t.editor.removeReservedWarning} ` : ""}
              {fmt(t.editor.removeBody, { title: confirm?.wish.title ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => confirm && void remove(confirm.wish)}
            >
              {t.editor.remove}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** One saved wish: a line that can be dragged, opened for editing, or removed. */
function WishRow({
  wish,
  onSave,
  onRemove,
  register,
}: {
  wish: Wish;
  onSave: (data: ParsedItem) => Promise<Result>;
  onRemove: () => void;
  register: Register;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: wish.key,
    disabled: editing,
  });
  const visual = wish.type ? ITEM_TYPE_VISUALS[wish.type] : DEFAULT_ITEM_VISUAL;
  const Icon = visual.icon;

  // Closing the form puts the focus back on the line it came from.
  const editButton = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (editing || !refocus.current) return;
    refocus.current = false;
    editButton.current?.focus();
  }, [editing]);
  function close() {
    refocus.current = true;
    setEditing(false);
  }

  const details = [
    wish.reserved ? `${t.owner.reservedBadge}: ${Math.min(wish.reserved, wish.quantity)}/${wish.quantity}` : null,
    wish.priority ? t.priorities[wish.priority] : null,
    wish.link ? hostOf(wish.link) : null,
    wish.description,
  ].filter(Boolean);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("bg-card first:rounded-t-lg last:rounded-b-lg", isDragging && "relative z-10 shadow-lg ring-1 ring-border")}
    >
      {editing ? (
        <div className="p-3">
          <ItemForm
            formKey={wish.key}
            initial={wish}
            onSave={async (data) => {
              const res = await onSave(data);
              if (res.ok) close();
              return res;
            }}
            onCancel={close}
            onRemove={onRemove}
            register={register}
          />
        </div>
      ) : (
        <div className="flex items-center gap-2 py-2 pr-1 pl-1.5">
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={t.editor.dragHandle}
            className="flex h-10 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
          >
            <GripVerticalIcon className="size-4" aria-hidden />
          </button>
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", visual.tone)} aria-hidden>
            <Icon className="size-4" />
          </span>
          {/* Clicking the text edits too; keyboard users have the pencil button. */}
          <div className="min-w-0 flex-1 cursor-pointer py-0.5" onClick={() => setEditing(true)}>
            <p className="font-medium break-words">
              {wish.title}
              {wish.quantity > 1 && <span className="ml-2 text-sm font-normal text-muted-foreground">× {wish.quantity}</span>}
            </p>
            {details.length > 0 && <p className="truncate text-sm text-muted-foreground">{details.join(" · ")}</p>}
          </div>
          <Button
            ref={editButton}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`${t.owner.edit}: ${wish.title}`}
            onClick={() => setEditing(true)}
          >
            <PencilIcon />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive"
            aria-label={`${t.editor.remove}: ${wish.title}`}
            onClick={onRemove}
          >
            <Trash2Icon />
          </Button>
        </div>
      )}
    </li>
  );
}

/** Quick actions on the owner page use the same fields and validation as the list editor. */
export function OwnerWishDialog({ listId, wish }: { listId: string; wish?: Wish & { id: string } }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const label = wish ? `${t.owner.edit}: ${wish.title}` : t.editor.addItem;

  async function save(data: ParsedItem): Promise<Result> {
    setSaving(true);
    const result = await attempt(() => wish ? updateItem(listId, wish.id, data) : addItem(listId, data));
    setSaving(false);
    if (result.ok) {
      setOpen(false);
      toast.success(t.editor.saved);
    }
    return result;
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!saving) setOpen(next); }}>
      <DialogTrigger asChild>
        {wish ? (
          <Button variant="ghost" size="icon" className="size-11" aria-label={label} title={label}><PencilIcon /></Button>
        ) : (
          <Button className="h-11"><PlusIcon /> {label}</Button>
        )}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogTitle className="pr-8 break-words">{label}</DialogTitle>
        <ItemForm formKey={wish?.id ?? "new"} initial={wish} onSave={save} onCancel={() => { if (!saving) setOpen(false); }} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * The form for one wish, new or existing. Enter in any one-line field or the
 * Save button saves; Escape or Cancel closes it without saving.
 */
function ItemForm({
  formKey,
  initial,
  onSave,
  onCancel,
  onRemove,
  register,
}: {
  formKey: string;
  /** The wish being edited; absent for a new one. */
  initial?: Wish;
  /** Resolves once the wish is saved. On success the parent closes this form. */
  onSave: (data: ParsedItem) => Promise<Result>;
  onCancel: () => void;
  onRemove?: () => void;
  register?: Register;
}) {
  const { t } = useI18n();
  const start = initial ? toDraft(initial) : EMPTY;
  const [draft, setDraft] = useState<Draft>(start);
  const [open, setOpen] = useState(!!(start.description || start.link || start.priority || start.type || start.quantity > 1));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [focusError, setFocusError] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const visual = draft.type ? ITEM_TYPE_VISUALS[draft.type] : DEFAULT_ITEM_VISUAL;
  const Icon = visual.icon;
  const id = (f: string) => `item-${formKey}-${f}`;
  const dirty = fingerprint(draft) !== fingerprint(start);

  function change(patch: Partial<Draft>) {
    setDraft((d) => ({ ...d, ...patch }));
    // A field that is being corrected stops showing its error.
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch) && k !== "form")));
  }

  function fail(next: Record<string, string>) {
    setErrors(next);
    if (next.description || next.link || next.quantity) setOpen(true);
    setFocusError((n) => n + 1);
  }
  useEffect(() => {
    if (focusError) box.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [focusError]);

  async function save(): Promise<boolean> {
    const parsed = itemInput.safeParse(draft);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0] ?? "form")] ??= issue.message;
      fail(next);
      return false;
    }
    setErrors({});
    setPending(true);
    const res = await onSave(parsed.data);
    if (res.ok) return true; // the parent closes this form
    setPending(false);
    fail({ [res.field && res.field in draft ? res.field : "form"]: res.error });
    return false;
  }

  // One save at a time: a second Enter, or "Next" while it is being saved, waits for the same result.
  const saving = useRef<Promise<boolean> | null>(null);
  function commit(): Promise<boolean> {
    saving.current ??= save().finally(() => {
      saving.current = null;
    });
    return saving.current;
  }

  // Lets the editor save this form when the user moves on without pressing Save.
  useEffect(() => {
    register?.(formKey, { dirty, commit });
    return () => register?.(formKey, null);
  });

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // Not for keys from a dropdown: its menu is rendered outside this box and closes itself.
    if (e.defaultPrevented || !e.currentTarget.contains(e.target as Node)) return;
    if (e.key === "Escape") {
      onCancel();
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing && e.target instanceof HTMLInputElement) {
      e.preventDefault(); // never "submit the surrounding form"
      void commit();
    }
  }

  const saveButton = (
    <Button type="button" className="h-10 px-4" disabled={pending} onClick={() => void commit()}>
      {pending ? <Loader2Icon className="animate-spin" /> : <CheckIcon />} {t.common.save}
    </Button>
  );
  const otherActions = (
    <>
      {onRemove && (
        <Button type="button" variant="ghost" className="text-destructive" disabled={pending} onClick={onRemove}>
          <Trash2Icon /> {t.editor.remove}
        </Button>
      )}
      <Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>
        {t.common.cancel}
      </Button>
    </>
  );

  return (
    <div ref={box} className="flex flex-col gap-3" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-2">
        <span className={cn("hidden size-10 shrink-0 items-center justify-center rounded-lg sm:flex", visual.tone)} aria-hidden>
          <Icon className="size-4" />
        </span>
        <Input
          id={id("title")}
          aria-label={t.editor.itemTitle}
          value={draft.title}
          onChange={(e) => change({ title: e.target.value })}
          autoFocus
          enterKeyHint="done"
          placeholder={t.editor.itemTitlePlaceholder}
          maxLength={LIMITS.itemTitle}
          aria-invalid={!!errors.title}
          className="h-10 flex-1"
        />
        {saveButton}
      </div>
      {(errors.title || errors.form) && (
        <p role="alert" className="text-sm text-destructive">
          {errorText(t, errors.title ?? errors.form)}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          className="-ml-2 text-muted-foreground"
          aria-expanded={open}
          aria-controls={id("details")}
          onClick={() => setOpen((v) => !v)}
        >
          <ChevronDownIcon className={cn("transition", open && "rotate-180")} />
          {open ? t.editor.itemLess : t.editor.itemMore}
        </Button>
        {!open && <span className="ml-auto flex items-center gap-1">{otherActions}</span>}
      </div>

      {open && (
        <div id={id("details")} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor={id("description")}>{t.editor.itemDescription}</FieldLabel>
            <Textarea
              id={id("description")}
              value={draft.description}
              onChange={(e) => change({ description: e.target.value })}
              placeholder={t.editor.itemDescriptionPlaceholder}
              maxLength={LIMITS.itemDescription}
              rows={2}
            />
          </Field>
          <Field data-invalid={!!errors.link}>
            <FieldLabel htmlFor={id("link")}>{t.editor.itemLink}</FieldLabel>
            <Input
              id={id("link")}
              type="url"
              inputMode="url"
              value={draft.link}
              onChange={(e) => change({ link: e.target.value })}
              onBlur={() => draft.link && setDraft((d) => ({ ...d, link: normalizeLink(d.link) }))}
              placeholder={t.editor.itemLinkPlaceholder}
              maxLength={LIMITS.link}
              aria-invalid={!!errors.link}
            />
            <FieldError>{errorText(t, errors.link)}</FieldError>
          </Field>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t.editor.itemType}</legend>
            <div className="flex flex-wrap gap-2">
              {ITEM_TYPES.map((type) => {
                const v = ITEM_TYPE_VISUALS[type];
                const TIcon = v.icon;
                const selected = draft.type === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => change({ type: selected ? null : type })}
                    className={cn(
                      "flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition",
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
                value={draft.priority ?? "none"}
                onValueChange={(v) => change({ priority: v === "none" ? null : (v as Priority) })}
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
                value={draft.quantity}
                onChange={(e) => change({ quantity: Math.max(1, Math.min(LIMITS.maxQuantity, Number(e.target.value) || 1)) })}
              />
              <FieldDescription>{t.editor.itemQuantityHint}</FieldDescription>
            </Field>
          </div>

          {/* The confirming action last, on the right. */}
          <div className="flex flex-wrap items-center justify-end gap-1">
            {otherActions}
            {saveButton}
          </div>
        </div>
      )}
    </div>
  );
}
