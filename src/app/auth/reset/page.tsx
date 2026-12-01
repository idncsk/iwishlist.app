import type { Metadata } from "next";
import { RequestResetForm } from "@/components/auth/reset-forms";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/request-context";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.auth.resetTitle, robots: { index: false } };
}

export default async function ResetPage() {
  const t = getDictionary(await getLocale());
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{t.auth.resetTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.auth.resetBody}</p>
      </div>
      <RequestResetForm />
    </main>
  );
}
