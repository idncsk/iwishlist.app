"use client";
import { Loader2Icon, MailIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { fmt, useI18n } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import { authClient, lastProvider, rememberProvider, type SocialProvider } from "@/lib/auth-client";
import { FacebookIcon, GoogleIcon } from "./provider-icons";

type Mode = "signin" | "signup";

export type AuthPanelProps = {
  providers: SocialProvider[];
  /** Where to go after a successful sign-in (relative path). */
  callbackURL: string;
  initialMode?: Mode;
  inAppBrowser?: boolean;
  /** Error code from an OAuth redirect (?error=...). */
  errorCode?: string | null;
  /** Called after an email sign-in succeeds instead of navigating (e.g. inside a sheet). */
  onSignedIn?: () => void;
};

export function authErrorMessage(t: Dictionary["auth"]["errors"], code?: string | null, status?: number) {
  if (status === 429) return t.rateLimited;
  switch (code?.toUpperCase()) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return t.invalidCredentials;
    case "EMAIL_NOT_VERIFIED":
      return t.emailNotVerified;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return t.userExists;
    case "PASSWORD_TOO_SHORT":
      return t.weakPassword;
    case "EMAIL_NOT_FOUND":
      return t.emailNotFound;
    case "ACCOUNT_NOT_LINKED":
      return t.accountNotLinked;
    case "INVALID_TOKEN":
    case "TOKEN_EXPIRED":
      return t.invalidToken;
    default:
      return t.generic;
  }
}

const noopSubscribe = () => () => {};

const PROVIDER_LABEL: Record<SocialProvider, string> = { google: "Google", facebook: "Facebook" };

export function AuthPanel({
  providers,
  callbackURL,
  initialMode = "signin",
  inAppBrowser = false,
  errorCode,
  onSignedIn,
}: AuthPanelProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [showEmail, setShowEmail] = useState(providers.length === 0 || initialMode === "signup");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(errorCode ? authErrorMessage(t.auth.errors, errorCode) : null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Read from localStorage after hydration (null on the server).
  const last = useSyncExternalStore(noopSubscribe, lastProvider, () => null);

  // In Facebook's in-app browser lead with Facebook (PRD SSO-8); otherwise
  // put the last-used provider first (SSO-5).
  const ordered = [...providers].sort((a, b) => {
    const first: SocialProvider | null = inAppBrowser ? "facebook" : last === "email" ? null : last;
    return Number(b === first) - Number(a === first);
  });

  const errorCallbackURL = `/auth/signin?next=${encodeURIComponent(callbackURL)}`;

  async function social(provider: SocialProvider) {
    setPending(provider);
    setError(null);
    rememberProvider(provider);
    const res = await authClient.signIn.social({
      provider,
      callbackURL,
      newUserCallbackURL: callbackURL,
      errorCallbackURL,
    });
    if (res.error) {
      setPending(null);
      setError(authErrorMessage(t.auth.errors, res.error.code, res.error.status));
    }
  }

  async function submitEmail(form: FormData) {
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setPending("email");
    setError(null);
    rememberProvider("email");

    if (mode === "signup") {
      const name = String(form.get("name") ?? "").trim() || email.split("@")[0];
      const res = await authClient.signUp.email({ name, email, password, callbackURL });
      setPending(null);
      if (res.error) return setError(authErrorMessage(t.auth.errors, res.error.code, res.error.status));
      return setSentTo(email);
    }

    // With onSignedIn the caller continues in place; a callbackURL would make
    // the client redirect on its own and run the follow-up twice.
    const res = await authClient.signIn.email(onSignedIn ? { email, password } : { email, password, callbackURL });
    if (res.error) {
      setPending(null);
      return setError(authErrorMessage(t.auth.errors, res.error.code, res.error.status));
    }
    if (onSignedIn) {
      setPending(null);
      onSignedIn();
    } else {
      router.replace(callbackURL);
      router.refresh();
    }
  }

  if (sentTo) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center" role="status">
        <MailIcon className="size-10 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-semibold">{t.auth.checkEmailTitle}</h2>
        <p className="text-sm text-muted-foreground">{fmt(t.auth.checkEmailBody, { email: sentTo })}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {inAppBrowser && providers.includes("google") && (
        <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">{t.auth.inAppBrowser}</p>
      )}

      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {ordered.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {ordered.map((p) => (
            <Button
              key={p}
              type="button"
              size="lg"
              variant={p === "facebook" ? "default" : "outline"}
              className={
                p === "facebook"
                  ? "relative h-12 bg-[#1877F2] text-base text-white hover:bg-[#166FE5]"
                  : "relative h-12 text-base"
              }
              disabled={pending !== null}
              onClick={() => social(p)}
            >
              {pending === p ? (
                <Loader2Icon className="size-5 animate-spin" />
              ) : p === "google" ? (
                <GoogleIcon className="size-5" />
              ) : (
                <FacebookIcon className="size-5" />
              )}
              {fmt(t.auth.continueWith, { provider: PROVIDER_LABEL[p] })}
              {last === p && (
                <span className="absolute -top-2 right-3 rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-foreground shadow-sm ring-1 ring-border">
                  {t.auth.lastUsed}
                </span>
              )}
            </Button>
          ))}
        </div>
      )}

      {ordered.length > 0 && (
        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <button
            type="button"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => setShowEmail((v) => !v)}
            aria-expanded={showEmail}
          >
            {showEmail ? t.auth.hideEmail : t.auth.useEmail}
          </button>
          <Separator className="flex-1" />
        </div>
      )}

      {showEmail && (
        <form onSubmit={(e) => { e.preventDefault(); void submitEmail(new FormData(e.currentTarget)); }} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            {mode === "signup" && (
              <Field>
                <FieldLabel htmlFor="auth-name">{t.auth.name}</FieldLabel>
                <Input id="auth-name" name="name" autoComplete="name" maxLength={80} />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="auth-email">{t.auth.email}</FieldLabel>
              <Input id="auth-email" name="email" type="email" autoComplete="email" required />
            </Field>
            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="auth-password">{t.auth.password}</FieldLabel>
                {mode === "signin" && (
                  <Link href="/auth/reset" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
                    {t.auth.forgot}
                  </Link>
                )}
              </div>
              <Input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                minLength={8}
                maxLength={128}
                required
              />
              {mode === "signup" && <FieldDescription>{t.auth.passwordHint}</FieldDescription>}
            </Field>
          </FieldGroup>
          <Button type="submit" size="lg" className="h-11" disabled={pending !== null}>
            {pending === "email" && <Loader2Icon className="size-4 animate-spin" />}
            {mode === "signup" ? t.auth.signUp : t.auth.signIn}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "signin" ? t.auth.noAccount : t.auth.haveAccount}{" "}
            <button
              type="button"
              className="font-medium text-foreground underline-offset-4 hover:underline"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
            >
              {mode === "signin" ? t.auth.switchToSignUp : t.auth.switchToSignIn}
            </button>
          </p>
        </form>
      )}

      <TermsNote />
    </div>
  );
}

function TermsNote() {
  const { t } = useI18n();
  const [before, rest] = t.auth.terms.split("{terms}");
  const [middle, after] = (rest ?? "").split("{privacy}");
  return (
    <p className="text-center text-xs leading-relaxed text-muted-foreground">
      {before}
      <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
        {t.auth.termsLink}
      </Link>
      {middle}
      <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
        {t.auth.privacyLink}
      </Link>
      {after}
    </p>
  );
}
