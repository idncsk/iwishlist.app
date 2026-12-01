import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListEditor } from "@/components/lists/list-editor";
import { getDictionary } from "@/i18n";
import { getOwnedList } from "@/lib/lists/queries";
import { getLocale } from "@/lib/request-context";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.editor.editTitle, robots: { index: false } };
}

export default async function EditListPage({ params }: PageProps<"/lists/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/lists/${id}/edit`);
  const data = getOwnedList(id, user.id);
  if (!data) notFound();
  const { list, items } = data;
  const t = getDictionary(await getLocale());

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t.editor.editTitle}</h1>
      <ListEditor
        mode="edit"
        listId={list.id}
        hasPassword={!!list.passwordHash}
        initial={{
          name: list.name,
          description: list.description ?? "",
          occasion: list.occasion,
          eventDate: list.eventDate ?? "",
          accessLevel: list.accessLevel,
          password: "",
          spoilerProtection: list.spoilerProtection,
          autoFulfil: list.autoFulfil,
          items: items.map((it) => ({
            key: it.id,
            id: it.id,
            title: it.title,
            description: it.description ?? "",
            link: it.link ?? "",
            priority: it.priority,
            type: it.type,
            quantity: it.quantity,
            // Only tell the owner an item is reserved when spoiler protection is off.
            reserved: list.spoilerProtection ? 0 : it.reserved,
          })),
        }}
      />
    </main>
  );
}
