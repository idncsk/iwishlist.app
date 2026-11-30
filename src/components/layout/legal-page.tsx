import type { Dictionary } from "@/i18n";
import { fmt } from "@/i18n";
import { LEGAL_UPDATED } from "@/content/legal";

export function LegalPage({
  title,
  t,
  notice,
  children,
}: {
  title: string;
  t: Dictionary;
  notice?: string | null;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          {notice}
        </p>
      )}
      <div className="flex flex-col gap-4 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-2 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
      <p className="text-sm text-muted-foreground">{fmt(t.legal.updated, { date: LEGAL_UPDATED })}</p>
    </main>
  );
}
