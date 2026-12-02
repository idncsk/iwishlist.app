import { EyeOffIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoList } from "@/components/landing/demo-list";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/request-context";
import { getUser } from "@/lib/session";

const SIGNUP = `/auth/signin?mode=signup&next=${encodeURIComponent("/lists/new")}`;

export default async function Home() {
  if (await getUser()) redirect("/dashboard"); // PRD LAND-6
  const t = getDictionary(await getLocale());
  const l = t.landing;

  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto grid w-full max-w-5xl items-center gap-10 px-4 pt-10 pb-16 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-16">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{l.title}</h1>
          <p className="text-lg text-pretty text-muted-foreground">{l.subtitle}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href={SIGNUP}>{l.cta}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base lg:hidden">
              <a href="#demo">{l.seeDemo}</a>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{l.free}</p>
        </div>
        <div id="demo" className="flex scroll-mt-20 flex-col gap-3">
          <p className="text-center text-sm font-medium text-muted-foreground">{l.demoLabel}</p>
          <DemoList />
        </div>
      </section>

      <section className="px-4 py-16">
        {/* Frosted panel: keeps the text readable over the seasonal backdrop. */}
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 rounded-3xl border bg-background/70 p-6 shadow-sm backdrop-blur-md sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight">{l.stepsTitle}</h2>
          <ol className="grid gap-6 sm:grid-cols-3">
            {l.steps.map((s, i) => (
              <li key={i} className="flex flex-col gap-2">
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="flex items-start gap-4 rounded-2xl border bg-card p-5">
            <EyeOffIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="flex flex-col gap-1">
              <h3 className="font-semibold">{l.privacyTitle}</h3>
              <p className="text-sm text-muted-foreground">{l.privacyBody}</p>
            </div>
          </div>
          <div className="flex justify-center">
            <Button asChild size="lg" className="h-12 px-6 text-base">
              <Link href={SIGNUP}>{l.finalCta}</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
