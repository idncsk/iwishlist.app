import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";
import { fmt, getDictionary } from "@/i18n";
import { sendMail, simpleHtml } from "./mail";
import { findSiteByHost, getDefaultSite, getSites, isLocale, type Site } from "./sites";

const isProd = process.env.NODE_ENV === "production";

function siteFromRequest(request?: Request): Site {
  return findSiteByHost(request?.headers.get("host")) ?? getDefaultSite();
}

function localeFor(u: object, site: Site) {
  const locale = (u as { locale?: unknown }).locale;
  return isLocale(locale) ? locale : site.locale;
}

const socialProviders: Parameters<typeof betterAuth>[0]["socialProviders"] = {};
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    prompt: "select_account",
  };
}
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  socialProviders.facebook = {
    clientId: process.env.FACEBOOK_APP_ID,
    clientSecret: process.env.FACEBOOK_APP_SECRET,
    scope: ["email", "public_profile"],
    // Facebook only returns confirmed primary emails.
    mapProfileToUser: (profile) => ({ emailVerified: Boolean(profile.email) }),
  };
}

export const enabledSocialProviders = Object.keys(socialProviders) as ("google" | "facebook")[];

export const auth = betterAuth({
  appName: getDefaultSite().name,
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: { user, session, account, verification },
  }),

  // Multi-domain (PRD SITE-1/SITE-6): auth URLs are built from the request
  // host, but only for hosts listed in SITES.
  baseURL: {
    allowedHosts: getSites().map((s) => s.host),
    fallback: getDefaultSite().origin,
    protocol: isProd ? "https" : "http",
  },
  trustedOrigins: getSites().map((s) => s.origin),

  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days, sliding (PRD SSO-9)
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  user: {
    // PRD AUTH-8. Lists and reservations cascade via foreign keys.
    deleteUser: { enabled: true },
    additionalFields: {
      locale: { type: "string", required: false, input: false },
      siteId: { type: "string", required: false, input: false },
    },
  },

  account: {
    accountLinking: {
      enabled: true,
      // Link social accounts by email only for providers that verify emails (PRD AUTH-5).
      trustedProviders: ["google", "facebook"],
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    async sendResetPassword({ user, url }, request) {
      const site = siteFromRequest(request);
      const t = getDictionary(localeFor(user, site)).email.reset;
      await sendMail({
        site,
        to: user.email,
        subject: fmt(t.subject, { site: site.name }),
        text: `${t.body}\n\n${url}\n\n${t.footer}`,
        html: simpleHtml({ heading: t.heading, body: t.body, cta: t.cta, url, footer: t.footer }),
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // unverified sign-in attempt re-sends the link
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    async sendVerificationEmail({ user, url }, request) {
      const site = siteFromRequest(request);
      const t = getDictionary(localeFor(user, site)).email.verify;
      await sendMail({
        site,
        to: user.email,
        subject: fmt(t.subject, { site: site.name }),
        text: `${t.body}\n\n${url}\n\n${t.footer}`,
        html: simpleHtml({ heading: t.heading, body: t.body, cta: t.cta, url, footer: t.footer }),
      });
    },
  },

  socialProviders,

  databaseHooks: {
    user: {
      create: {
        // Remember where the user signed up (email branding, default locale).
        async before(data, ctx) {
          const site = siteFromRequest(ctx?.request);
          const cookieLocale = ctx?.request?.headers
            .get("cookie")
            ?.match(/(?:^|;\s*)locale=(\w+)/)?.[1];
          return {
            data: {
              ...data,
              siteId: site.id,
              locale: isLocale(cookieLocale) ? cookieLocale : site.locale,
            },
          };
        },
      },
    },
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
    },
  },

  advanced: {
    // Behind nginx (TRUST_PROXY=true) the client IP comes from X-Real-IP, which
    // nginx overwrites; it is used for rate limiting and session records.
    ipAddress: { ipAddressHeaders: process.env.TRUST_PROXY === "true" ? ["x-real-ip"] : [] },
    useSecureCookies: isProd,
  },

  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
