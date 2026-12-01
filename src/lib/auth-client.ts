"use client";
import { createAuthClient } from "better-auth/react";

// No baseURL: always talk to the current origin, so every configured domain
// uses its own /api/auth endpoints and cookies.
export const authClient = createAuthClient();

export type SocialProvider = "google" | "facebook";

const LAST_PROVIDER_KEY = "lastAuthProvider";

export function rememberProvider(p: SocialProvider | "email") {
  try {
    localStorage.setItem(LAST_PROVIDER_KEY, p);
  } catch {}
}

export function lastProvider(): SocialProvider | "email" | null {
  try {
    const v = localStorage.getItem(LAST_PROVIDER_KEY);
    return v === "google" || v === "facebook" || v === "email" ? v : null;
  } catch {
    return null;
  }
}
