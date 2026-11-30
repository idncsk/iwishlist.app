import type { Metadata } from "next";
import { ListEditor } from "@/components/lists/list-editor";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/request-context";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.editor.newTitle, robots: { index: false } };
}

export default async function NewListPage() {
  await requireUser("/lists/new");
  const t = getDictionary(await getLocale());
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t.editor.newTitle}</h1>
      <ListEditor mode="create" />
    </main>
  );
}
