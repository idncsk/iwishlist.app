"use client";
import { DownloadIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setLocale } from "@/app/actions/locale";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { LOCALES } from "@/lib/sites";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("name") ?? "").trim();
        if (!value) return;
        setPending(true);
        const res = await authClient.updateUser({ name: value.slice(0, 80) });
        setPending(false);
        if (res.error) toast.error(t.common.somethingWentWrong);
        else {
          toast.success(t.account.saved);
          router.refresh();
        }
      }}
    >
      <Field>
        <FieldLabel htmlFor="acc-name">{t.account.name}</FieldLabel>
        <Input id="acc-name" name="name" defaultValue={name} maxLength={80} required autoComplete="name" />
      </Field>
      <Field>
        <FieldLabel htmlFor="acc-email">{t.account.email}</FieldLabel>
        <Input id="acc-email" value={email} readOnly disabled />
      </Field>
      <Field>
        <FieldLabel htmlFor="acc-locale">{t.account.language}</FieldLabel>
        <Select
          value={locale}
          onValueChange={(v) =>
            start(async () => {
              await setLocale(v);
              router.refresh();
            })
          }
        >
          <SelectTrigger id="acc-locale" className="w-full sm:w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LOCALES.map((l) => (
              <SelectItem key={l} value={l}>
                {t.common.languages[l]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Button type="submit" className="w-fit" disabled={pending}>
        {pending && <Loader2Icon className="animate-spin" />}
        {t.account.save}
      </Button>
    </form>
  );
}

export function ExportButton() {
  const { t } = useI18n();
  return (
    <Button asChild variant="outline" className="w-fit">
      <a href="/api/account/export" download>
        <DownloadIcon /> {t.account.exportCta}
      </a>
    </Button>
  );
}

export function DeleteAccount() {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="w-fit border-destructive/40 text-destructive hover:bg-destructive/10">
          <Trash2Icon /> {t.account.deleteCta}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.account.deleteConfirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>{t.account.deleteConfirmBody}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={pending}
            onClick={async (e) => {
              e.preventDefault();
              setPending(true);
              const res = await authClient.deleteUser({ callbackURL: "/" });
              setPending(false);
              if (res.error) {
                // Better Auth requires a recent sign-in for destructive actions.
                toast.error(res.error.code === "SESSION_EXPIRED" ? t.account.deleteReauth : t.common.somethingWentWrong);
                if (res.error.code === "SESSION_EXPIRED") router.push("/auth/signin?next=/account");
                return;
              }
              router.push("/");
              router.refresh();
            }}
          >
            {pending && <Loader2Icon className="animate-spin" />}
            {t.account.deleteConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
