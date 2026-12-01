"use client";
import { LanguagesIcon, SnowflakeIcon, LayoutListIcon, LogOutIcon, MonitorIcon, MoonIcon, SunIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setSnowEnabled, snowEnabled, subscribeSnow, useTheme, type Theme } from "@/components/theme";
import { useSyncExternalStore, useTransition } from "react";
import { setLocale } from "@/app/actions/locale";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n/client";
import { authClient } from "@/lib/auth-client";
import { LOCALES } from "@/lib/sites";

function LanguageItems() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <DropdownMenuRadioGroup
      value={locale}
      onValueChange={(v) =>
        start(async () => {
          await setLocale(v);
          router.refresh();
        })
      }
    >
      {LOCALES.map((l) => (
        <DropdownMenuRadioItem key={l} value={l}>
          {t.common.languages[l]}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

function SnowToggle() {
  const { t } = useI18n();
  const { siteTheme } = useTheme();
  const on = useSyncExternalStore(subscribeSnow, snowEnabled, () => true);
  if (siteTheme !== "christmas") return null;
  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuCheckboxItem
        checked={on}
        onCheckedChange={(v) => setSnowEnabled(v === true)}
        onSelect={(e) => e.preventDefault()}
      >
        <SnowflakeIcon /> {t.nav.snow}
      </DropdownMenuCheckboxItem>
    </>
  );
}

function ThemeItems() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  return (
    <>
    <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
      <DropdownMenuRadioItem value="light">
        <SunIcon /> {t.nav.themeLight}
      </DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="dark">
        <MoonIcon /> {t.nav.themeDark}
      </DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="system">
        <MonitorIcon /> {t.nav.themeSystem}
      </DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
    <SnowToggle />
    </>
  );
}

export function GuestMenu() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t.common.language}>
            <LanguagesIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>{t.common.language}</DropdownMenuLabel>
          <LanguageItems />
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{t.nav.theme}</DropdownMenuLabel>
          <ThemeItems />
        </DropdownMenuContent>
      </DropdownMenu>
      <Button asChild size="sm">
        <Link href="/auth/signin">{t.nav.signIn}</Link>
      </Button>
    </div>
  );
}

export function UserMenu({ name, email, image }: { name: string; email: string; image?: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label={t.nav.account}>
          <Avatar className="size-8">
            {image && <AvatarImage src={image} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback>{initials || <UserIcon />}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard">
            <LayoutListIcon /> {t.nav.dashboard}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserIcon /> {t.nav.account}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <LanguagesIcon /> {t.common.language}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <LanguageItems />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <SunIcon /> {t.nav.theme}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <ThemeItems />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={async () => {
            await authClient.signOut();
            router.push("/");
            router.refresh();
          }}
        >
          <LogOutIcon /> {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
