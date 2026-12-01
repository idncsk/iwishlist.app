import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { DeleteAccount, ExportButton, ProfileForm } from "@/components/account/account-forms";
import { db } from "@/db";
import { account } from "@/db/schema";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/request-context";
import { requireUser } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.account.title, robots: { index: false } };
}

const PROVIDER_NAMES: Record<string, string> = { google: "Google", facebook: "Facebook", credential: "E-mail" };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const t = getDictionary(await getLocale());
  const providers = db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, user.id))
    .all()
    .map((a) => PROVIDER_NAMES[a.providerId] ?? a.providerId);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t.account.title}</h1>

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5" aria-labelledby="acc-profile">
        <h2 id="acc-profile" className="font-semibold">
          {t.account.profile}
        </h2>
        <ProfileForm name={user.name} email={user.email} />
        <p className="text-sm text-muted-foreground">
          {t.account.signInMethods}: {providers.join(", ")}
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5" aria-labelledby="acc-export">
        <h2 id="acc-export" className="font-semibold">
          {t.account.exportTitle}
        </h2>
        <p className="text-sm text-muted-foreground">{t.account.exportBody}</p>
        <ExportButton />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 p-5" aria-labelledby="acc-delete">
        <h2 id="acc-delete" className="font-semibold text-destructive">
          {t.account.deleteTitle}
        </h2>
        <p className="text-sm text-muted-foreground">{t.account.deleteBody}</p>
        <DeleteAccount />
      </section>
    </main>
  );
}
