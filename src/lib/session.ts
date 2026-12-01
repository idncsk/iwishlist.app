import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

/** Current session or null. Deduplicated per request. */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export async function getUser() {
  return (await getSession())?.user ?? null;
}

/** For pages/actions that need a signed-in user; redirects to sign-in otherwise. */
export async function requireUser(returnTo = "/dashboard") {
  const user = await getUser();
  if (!user) redirect(`/auth/signin?next=${encodeURIComponent(returnTo)}`);
  return user;
}
