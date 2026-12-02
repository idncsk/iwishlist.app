import { GiftIcon } from "lucide-react";
import Link from "next/link";
import { getSite } from "@/lib/request-context";
import { getUser } from "@/lib/session";
import { GuestMenu, UserMenu } from "./header-controls";

export async function SiteHeader() {
  const [site, user] = await Promise.all([getSite(), getUser()]);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
          <GiftIcon className="size-7 text-(--festive)" strokeWidth={1.75} aria-hidden />
          {site.name}
        </Link>
        {user ? <UserMenu name={user.name} email={user.email} image={user.image} /> : <GuestMenu />}
      </div>
    </header>
  );
}
