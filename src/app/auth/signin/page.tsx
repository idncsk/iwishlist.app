import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth/auth-panel";
import { fmt, getDictionary } from "@/i18n";
import { enabledSocialProviders } from "@/lib/auth";
import { getLocale, getSite, isInAppBrowser } from "@/lib/request-context";
import { safePath } from "@/lib/safe-path";
import { getUser } from "@/lib/session";

// Reads search params on the server; allowed to block.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.nav.signIn, robots: { index: false } };
}

export default async function SignInPage({ searchParams }: PageProps<"/auth/signin">) {
  const sp = await searchParams;
  const next = safePath(typeof sp.next === "string" ? sp.next : null);
  const mode = sp.mode === "signup" ? "signup" : "signin";
  const error = typeof sp.error === "string" ? sp.error : null;

  if (await getUser()) redirect(next);

  const [site, locale, inApp] = await Promise.all([getSite(), getLocale(), isInAppBrowser()]);
  const t = getDictionary(locale);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          {fmt(mode === "signup" ? t.auth.signUpTitle : t.auth.title, { site: site.name })}
        </h1>
        <p className="text-sm text-muted-foreground">{t.auth.subtitle}</p>
      </div>
      <AuthPanel
        providers={enabledSocialProviders}
        callbackURL={next}
        initialMode={mode}
        inAppBrowser={inApp}
        errorCode={error}
      />
    </main>
  );
}
