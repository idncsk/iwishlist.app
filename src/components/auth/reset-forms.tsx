"use client";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { fmt, useI18n } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "./auth-panel";

export function RequestResetForm() {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(form: FormData) {
    const email = String(form.get("email") ?? "").trim();
    setPending(true);
    setError(null);
    const res = await authClient.requestPasswordReset({ email, redirectTo: "/auth/reset/new" });
    setPending(false);
    if (res.error && res.error.status === 429) return setError(t.auth.errors.rateLimited);
    // Same message whether or not the account exists (no account enumeration).
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <p role="status" className="rounded-md bg-muted p-4 text-sm">
        {fmt(t.auth.resetSent, { email: sentTo })}
      </p>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }} className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Field>
        <FieldLabel htmlFor="reset-email">{t.auth.email}</FieldLabel>
        <Input id="reset-email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" size="lg" className="h-11" disabled={pending}>
        {pending && <Loader2Icon className="size-4 animate-spin" />}
        {t.auth.resetSend}
      </Button>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string | null }) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : t.auth.errors.invalidToken);

  async function submit(form: FormData) {
    if (!token) return;
    setPending(true);
    setError(null);
    const res = await authClient.resetPassword({ newPassword: String(form.get("password") ?? ""), token });
    setPending(false);
    if (res.error) return setError(authErrorMessage(t.auth.errors, res.error.code, res.error.status));
    setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="rounded-md bg-muted p-4 text-sm">{t.auth.newPasswordDone}</p>
        <Button asChild size="lg">
          <Link href="/auth/signin">{t.auth.signIn}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }} className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Field>
        <FieldLabel htmlFor="new-password">{t.auth.newPassword}</FieldLabel>
        <Input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          disabled={!token}
        />
        <FieldDescription>{t.auth.passwordHint}</FieldDescription>
      </Field>
      <Button type="submit" size="lg" className="h-11" disabled={pending || !token}>
        {pending && <Loader2Icon className="size-4 animate-spin" />}
        {t.auth.newPasswordSave}
      </Button>
    </form>
  );
}
