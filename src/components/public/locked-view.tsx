"use client";
import { LockIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { unlockList } from "@/app/actions/reservations";
import { useI18n } from "@/i18n/client";
import { UnlockForm } from "./public-items";

/** Password gate for private lists (PRD §3.6). */
export function LockedView({ code }: { code: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
          <LockIcon className="size-6 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{t.list.lockedTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.list.lockedBody}</p>
      </div>
      <UnlockForm
        code={code}
        submitLabel={t.list.unlock}
        error={error}
        pending={pending}
        onSubmit={async (password) => {
          setPending(true);
          setError(null);
          const res = await unlockList(code, password);
          setPending(false);
          if (res.ok) router.refresh();
          else setError(t.list.errors[res.error] ?? t.common.somethingWentWrong);
        }}
      />
    </div>
  );
}
