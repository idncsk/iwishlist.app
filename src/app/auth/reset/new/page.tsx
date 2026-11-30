import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth/reset-forms";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/request-context";

// Reads search params on the server; allowed to block.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.auth.newPasswordTitle, robots: { index: false } };
}

export default async function NewPasswordPage({ searchParams }: PageProps<"/auth/reset/new">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" && sp.error === undefined ? sp.token : null;
  const t = getDictionary(await getLocale());
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-center text-2xl font-semibold tracking-tight">{t.auth.newPasswordTitle}</h1>
      <NewPasswordForm token={token} />
    </main>
  );
}
