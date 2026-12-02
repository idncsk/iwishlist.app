# iwishlist.app — Product Requirements Document

> **iwishlist.app** (Slovak brand: **darujmi.sk**, "gift me") — a simple, secure, minimalist wish-list app. Create a list for an occasion, share it, and let friends and family reserve gifts anonymously so nobody buys duplicates or unwanted presents.

| | |
|---|---|
| Status | Draft v1.0, single source of truth |
| Date | 2026-11-30 |
| Supersedes | `prd.txt`, `prd-claude.md`, `prd-chatgpt.md`, `Project Requirements.txt` (removed; see git tag `legacy-v0`) |
| Domains | `iwishlist.app` (primary, international) and `darujmi.sk` (Slovakia-focused), served by one backend. Both are configurable (see 5.5). |
| Languages | English, Slovak and German. The default depends on the domain. |

Priority key: **[M]** Must (MVP), **[S]** Should (MVP if cheap, otherwise next release), **[C]** Could (Phase 2).

---

## 1. Goals and non-goals

### Goals
1. Anyone can create and share a wish list in under 2 minutes.
2. Gift givers can reserve an item in 3 clicks or fewer, including first-time sign-in.
3. Reservations stay anonymous. The list owner never learns who reserved what.
4. Lists look good when shared on Facebook, with a proper preview card.
5. The app runs on one self-hosted box (a Proxmox LXC or a Docker container) and keeps all data in a local database.
6. One deployment can serve several domains (brands) with shared accounts and lists. Nothing domain-specific is hard-coded.

### Non-goals (out of scope)
Chat, comments, payments, gift purchase or delivery tracking, social-network features (followers, feeds), marketplace or affiliate integrations, native mobile apps, guest (signed-out) reservations, admin roles or an admin UI.

### Guiding principle
> A digital gift registry without the tacky, over-engineered junk. Grandma should be able to use it without calling for help.

---

## 2. Users

| Persona | Needs |
|---|---|
| **Owner**: has a birthday, wedding, baby shower, Christmas and so on | Creates lists quickly, shares them easily, isn't spoiled on surprises |
| **Giver**: friend or family member | Opens the link, sees what's still available, reserves an item with no friction |
| **Visitor**: arrived from a Facebook post | Sees a clean preview and is gently asked to sign in only when reserving |

---

## 3. Functional requirements

### 3.1 Authentication and accounts

| ID | Requirement | Pri |
|---|---|---|
| AUTH-1 | Sign in or sign up with **Google** (OAuth 2.0 / OIDC) | M |
| AUTH-2 | Sign in or sign up with **Facebook** (Facebook Login, scopes `public_profile`, `email` only) | M |
| AUTH-3 | Sign up with email and password, with email verification | M |
| AUTH-4 | Password reset by email | M |
| AUTH-5 | Link accounts automatically by **verified** email. Never link on an unverified email. | M |
| AUTH-6 | Handle a Facebook account that returns no email: ask the user for an email and verify it before the account can own lists | M |
| AUTH-7 | Profile: edit display name, email, language, and notification preferences | S |
| AUTH-8 | Delete account (with confirmation). This hard-deletes the user's lists and reservations. | M |
| AUTH-9 | Export my data (JSON download), for GDPR | S |
| AUTH-10 | Facebook **Data Deletion Callback** endpoint plus a status page (required by Meta for apps in Live mode) | M |
| AUTH-11 | Magic-link (passwordless) email sign-in | C |

Sessions use secure, httpOnly, SameSite=Lax cookies. Idle timeout is 30 days for "remember me" and 24 h otherwise. There are no JWTs in localStorage.

#### Frictionless sign-in

Every giver must have an account to reserve (there are no guest reservations, see RES-1), so sign-in is the most important flow in the app. A giver who arrives from a Facebook post should be able to reserve within 2 taps of sign-in.

| ID | Requirement | Pri |
|---|---|---|
| SSO-1 | Sign-in happens **in place**: tapping "Reserve" while signed out opens a sheet or modal over the list, not a redirect to a separate auth page | M |
| SSO-2 | **Intent is preserved**: after sign-in, the giver lands back on the same list and the item they tapped is reserved automatically, followed by the confirmation. No second tap is needed. This also applies when sign-in goes through a full OAuth redirect. | M |
| SSO-3 | Google and Facebook are the large primary buttons. Email + password sits behind a smaller "Use email instead" link. | M |
| SSO-4 | **Google One Tap / FedCM** prompt on list pages for signed-out visitors who already have a Google session in the browser | S |
| SSO-5 | Remember the last-used provider on the device and highlight it ("Last time you used Facebook") | S |
| SSO-6 | First social sign-in creates the account silently: no extra profile form, no terms checkbox wall (terms are accepted by continuing, with links shown under the buttons) | M |
| SSO-7 | Unlocking a `protected`/`private` list and signing in happen in one flow: ask for the list password and sign-in in a single sheet, in whichever order requires fewer steps | S |
| SSO-8 | Facebook's in-app browser (opened from the Facebook app) must work end-to-end: test Google sign-in there too, and if Google blocks embedded browsers, show an "Open in browser" hint and lead with Facebook | M |
| SSO-9 | Long sessions by default (30 days, sliding), so returning givers are rarely asked to sign in again | M |

### 3.2 Landing page

A first-time visitor must understand within a few seconds what the app does and what a list looks like.

| ID | Requirement | Pri |
|---|---|---|
| LAND-1 | One-sentence value proposition above the fold, for example "Make a wish list, share it, and never get the same book twice." | M |
| LAND-2 | An embedded **demo list** rendered with the real list component: a sample birthday list with several items, some shown as reserved, so visitors see exactly what their friends will see | M |
| LAND-3 | The demo is interactive but safe: tapping "Reserve" on a demo item shows the reserved state locally and explains that real lists require sign-in. Nothing is written to the DB. | S |
| LAND-4 | A 3-step explainer: **Create a list → Share it → Friends reserve gifts anonymously** | M |
| LAND-5 | Primary call to action "Create your list", which goes straight to sign-in and then to the new-list wizard | M |
| LAND-6 | Signed-in users who open `/` are sent to the dashboard | M |

### 3.3 Dashboard

| ID | Requirement | Pri |
|---|---|---|
| DASH-1 | Show the **active** lists first. Below them, collapsible sections for **fulfilled** and **canceled** lists. | M |
| DASH-2 | A round "+" button (fixed, bottom-right on mobile) creates a new list | M |
| DASH-3 | Per-list card: name, occasion, expiry date, item count, and reserved count (subject to the spoiler setting, see LIST-9) | M |
| DASH-4 | An empty state with a one-line explanation and a "Create your first list" call to action | M |
| DASH-5 | A **"Reserved by me"** section listing the items I've reserved on other people's lists, so I can cancel or remember them | S |

### 3.4 Wish lists

**Fields**

| Field | Rules |
|---|---|
| Name | required, 1–128 chars |
| Description | optional, ≤ 512 chars |
| Occasion | optional: Birthday, Name day, Christmas, Wedding, Baby shower, Other |
| Event / expiry date | optional date. The list becomes *fulfilled* the day after this date. |
| Access level | `public` / `protected` / `private` (see 3.6) |
| Password | required for `protected` and `private`. Stored hashed (scrypt). |
| Spoiler protection | boolean, default **on** (see LIST-9) |

**Item fields**

| Field | Rules |
|---|---|
| Title | required, 1–128 chars |
| Description | optional, ≤ 2048 chars |
| Link | optional, http(s) URL only, ≤ 2048 chars |
| Priority | optional: *Must have* / *Nice to have* / *If you insist* |
| Type | optional: Book, Trip, Clothing, Electronics, Experience, Other. Shows as an icon and accent on the item card, which gives lists visual variety when items have no image. Kept only because of this visual value: if the design doesn't use it, drop it. **[S]** |
| Quantity | integer ≥ 1, default 1. For example, "3× wine glasses" can be reserved by up to 3 people. **[S]** |
| Image | **[C]** upload or the link's og:image |
| Price range | **[C]** |

Each list shows a soft warning above 20 items and has a hard cap of 100.

| ID | Requirement | Pri |
|---|---|---|
| LIST-1 | Create a list. The flow is a short wizard: basics, then items, then sharing. | M |
| LIST-2 | Edit list details and add, edit, remove, and reorder items at any time | M |
| LIST-3 | Change the access level and password at any time | M |
| LIST-4 | Close the list manually (→ *canceled*) | M |
| LIST-5 | Mark the list fulfilled manually (→ *fulfilled*) | M |
| LIST-6 | Reopen a fulfilled or canceled list (→ *active*) | S |
| LIST-7 | Delete a list (with confirmation). This hard-deletes its items and reservations. | M |
| LIST-8 | Duplicate a list for a new occasion. Items are copied and reservations are not. | S |
| LIST-9 | **Spoiler protection**: when it is on, the owner sees only aggregate counts ("4 of 12 reserved") and not *which* items are reserved. When it is off, reserved items show as greyed out to the owner too. Nobody but the giver ever sees *who* reserved an item. | M |
| LIST-10 | Removing an item that has been reserved warns the owner, and the giver is notified (see NOTIF-3) | S |

### 3.5 List lifecycle

```
            ┌──────── reopen ────────┐
            ▼                        │
 create → ACTIVE ──expiry passes───► FULFILLED
            │   └──owner marks done─►    ▲
            │                            │ (optional: auto when all items reserved)
            └──owner closes──► CANCELED ─┘ reopen → ACTIVE
```

- Expiry runs on read and in a daily job, so it never depends on a single cron.
- *Fulfilled* and *canceled* lists stay viewable through their link as read-only, with a banner. They cannot be reserved.
- Auto-fulfil when every item is reserved is an owner setting that is **off** by default. **[C]**

### 3.6 Access levels and reserving

| Level | Who can **view** with the link | Who can **reserve** |
|---|---|---|
| `public` | anyone | any signed-in user |
| `protected` | anyone | signed-in users who enter the list password (once per session) |
| `private` | only someone who enters the list password | signed-in users who have unlocked the list |

| ID | Requirement | Pri |
|---|---|---|
| RES-1 | Reserving requires a signed-in account. There are **no guest reservations** (decided). The sign-in flow carries this cost and must meet the SSO requirements in 3.1. | M |
| RES-2 | A giver can reserve one or more items, and can see and cancel their own reservations | M |
| RES-3 | Other viewers see a reserved item as greyed out with the label "Reserved". They never see who reserved it. | M |
| RES-4 | The owner cannot reserve items on their own list | M |
| RES-5 | Reservation is atomic: two simultaneous reservations of the last unit result in exactly one success (DB constraint plus transaction) | M |
| RES-6 | The giver sees a confirmation screen with "Add a reminder" (.ics download) and "Cancel reservation" | S |
| RES-7 | Password attempts on lists are rate-limited per IP and per list | M |

### 3.7 Sharing (Facebook-first)

| ID | Requirement | Pri |
|---|---|---|
| SHARE-1 | Every list has a short, unguessable, typeable URL: `{site}/l/{code}`, for example `iwishlist.app/l/k7mq3xpa` or `darujmi.sk/l/k7mq3xpa`. The code is 8 chars from an unambiguous alphabet (no 0/O/1/l/I) and is independent of the DB id. | M |
| SHARE-2 | **Share to Facebook** button for the list. It opens the Facebook share dialog (`facebook.com/sharer/sharer.php?u=…`), which needs no SDK and no app review. | M |
| SHARE-3 | **Share a single item**: deep link `{site}/l/{code}#item-{n}` (or `/l/{code}/i/{n}`) with its own preview, and a Facebook share button on each item | S |
| SHARE-4 | **Open Graph and Twitter-card meta** on every list and item page: `og:title`, `og:description`, `og:url`, `og:type`, `og:locale`, `fb:app_id`, and `og:image` (1200×630) | M |
| SHARE-5 | **Dynamic OG image** rendered server-side: list name, occasion, owner first name, item count, and branding | M |
| SHARE-6 | **Privacy-safe previews**: `protected` lists show their name and occasion and no items. `private` lists show only a generic "You've been invited to a wish list" card. Reservation state never appears in previews. | M |
| SHARE-7 | On mobile, the native share sheet (Web Share API) is the primary button, which covers Messenger, WhatsApp, and others | M |
| SHARE-8 | Copy-link button, email (`mailto:`), WhatsApp, and Facebook Messenger buttons | M (copy, email) / S (rest) |
| SHARE-9 | QR code for the list, downloadable as PNG for printed invitations | S |
| SHARE-10 | Rotate the share code. The old link stops working, which is useful if a link leaks. | S |
| SHARE-11 | Twitter/X share button | C |

> Note: Facebook caches previews. Expose a "Refresh preview" hint for owners, or call the Graph API scrape endpoint when a list's title or image changes. **[S]**

### 3.8 Notifications (email)

| ID | Requirement | Pri |
|---|---|---|
| NOTIF-1 | Transactional emails: verification, password reset, account deletion confirmation | M |
| NOTIF-2 | Giver reminder N days (default 14) before the list's event date, for items they reserved | S |
| NOTIF-3 | Notify the giver if a reserved item or list is removed or canceled | S |
| NOTIF-4 | Notify the owner that the expiry date is approaching | C |
| NOTIF-5 | Notify the owner that "someone reserved an item", with no identity and only when spoiler protection is off | C |

Email goes through any SMTP server configured by env vars. Every non-transactional email has a one-click unsubscribe.

---

## 4. Non-functional requirements

### 4.1 Security
- OWASP ASVS L1 baseline. All input is validated server-side with shared Zod schemas, and output is encoded by default (React).
- Passwords (user and list) are hashed with **scrypt** (Better Auth's built-in hasher).
- CSRF protection on all state-changing requests. Cookie sessions use SameSite=Lax plus origin checking.
- Rate limiting on sign-in, sign-up, password reset, list-password unlock, and reservation endpoints.
- Strict security headers: CSP, HSTS, X-Content-Type-Options, Referrer-Policy, frame-ancestors none.
- Item links are rendered with `rel="noopener noreferrer nofollow ugc"`. Only http(s) schemes are allowed.
- Secrets come from env vars only and are never committed. `.env.example` documents every key.
- Dependencies are kept current: Renovate or Dependabot plus `npm audit` in CI.

### 4.2 Privacy and GDPR
- Reservation identity is stored (so givers can manage their own reservations) and is **never** exposed to owners or other viewers through the UI, the API, or OG previews.
- No third-party analytics or tracking pixels, and no Facebook SDK on public pages. The share dialog is a plain link.
- Pages: privacy policy, terms, and Facebook data-deletion instructions, in both SK and EN.
- Right to be forgotten (AUTH-8), data export (AUTH-9), and minimal OAuth scopes.
- Cookies are strictly necessary only, so no cookie banner is required.

### 4.3 UX and accessibility
- Mobile-first, clean "paper" aesthetic with lots of whitespace, plus a light and dark theme. The seasonal Christmas theme is optional.
- At most 3 clicks for any core action. Error messages are clear and human.
- WCAG 2.1 AA: keyboard navigation, visible focus, screen-reader labels, contrast, and alt text.
- i18n: **English, Slovak and German** (legal pages in DE fall back to English for now). The default comes from the domain (`iwishlist.app` → EN, `darujmi.sk` → SK). The user's saved preference wins over that, then a manual switch. Adding a language must not require code changes outside the dictionaries.

### 4.4 Performance
- LCP under 2 s on 4G for list pages. FCP under 1 s on desktop.
- The public list page is server-rendered and works without JS for viewing.
- API p95 under 200 ms on the reference LXC (2 vCPU, 1 GB RAM).

---

## 5. Technical architecture

### 5.1 Decision summary

| Concern | Choice | Why |
|---|---|---|
| Runtime | **Node.js 24 LTS** | One runtime for LXC and Docker |
| App framework | **Next.js (App Router), TypeScript**, as **one deployable app**, built fresh (the old client/server prototype is preserved at git tag `legacy-v0`) | SSR is needed for OG tags and dynamic OG images. One process and one port make ops simpler. |
| UI | Tailwind CSS + shadcn/ui, lucide icons | Used in the prototype. Its components and SK/EN dictionaries can be reused from `legacy-v0`. |
| Auth | **Better Auth** with the Google, Facebook, and email+password providers and the Drizzle adapter | Built-in email/password with verification, account linking, rate limiting, DB sessions, and native multi-domain support (`baseURL.allowedHosts`) |
| DB | **SQLite** (local file, WAL mode) via **Drizzle ORM** + better-sqlite3. Migrations are SQL files in `drizzle/` and are applied by the app at startup. | "DB must be local": no extra service, trivial backups, enough for this scale. No ORM CLI or code generation needed at runtime. |
| Validation | Zod (schemas shared between forms and server) | |
| OG images | `next/og` (Satori) | No headless browser |
| Email | Nodemailer over SMTP | Provider-agnostic |
| Jobs | In-process scheduler (for example `node-cron`) for expiry and reminders. Runs must be idempotent. | No extra service |
| Tests | Vitest (unit), Playwright (e2e: create → share → reserve) | |

If concurrency ever outgrows SQLite, the Drizzle schema can be moved to a local PostgreSQL in the same LXC or compose stack without app changes. That move is not needed for the MVP.

### 5.2 Data model (outline)

```
User            id, name, email (unique), emailVerified, image, locale, siteId, createdAt
Account         userId → User, provider (google|facebook|credential), providerAccountId, …
Session         userId → User, token, expiresAt, …
Verification    identifier, value, expiresAt
Wishlist        id, ownerId → User, shareCode (unique), name, description, occasion,
                eventDate, status (active|fulfilled|canceled), accessLevel,
                passwordHash?, spoilerProtection, autoFulfil, siteId, createdAt, updatedAt
WishlistItem    id, wishlistId → Wishlist, position, title, description, link,
                priority, type, quantity, createdAt, updatedAt
Reservation     id, itemId → WishlistItem, userId → User, quantity, createdAt
                UNIQUE(itemId, userId)
```

Deletes cascade from User to Wishlist to WishlistItem to Reservation, and from User to Reservation.

`siteId` records the domain where the user signed up or the list was created. It is used for the list's share URL, canonical URL, and email branding (see 5.5).

### 5.3 Routes

| Path | Purpose |
|---|---|
| `/` | Landing page |
| `/auth/signin`, `/auth/signup`, `/auth/reset` | Auth |
| `/dashboard` | Owner dashboard plus "Reserved by me" |
| `/lists/new`, `/lists/{id}/edit` | List management |
| `/l/{code}` | Public list view |
| `/l/{code}/i/{n}` | Single item share |
| `/l/{code}/og` | Dynamic OG image (explicit route so its URL always uses the list's domain) |
| `/account` | Profile, export, delete |
| `/privacy`, `/terms`, `/data-deletion` | Legal pages (required for Facebook Login) |
| `/api/auth/*` | Auth provider callbacks |
| `/api/facebook/data-deletion` | Meta data-deletion callback |
| `/api/health` | Liveness and readiness (checks the DB) |

Locale is a cookie or user preference rather than a path prefix, so share URLs stay short and identical across languages.

### 5.4 Configuration (env)

`SITES` (see 5.5), `DEFAULT_SITE`, `DATABASE_URL=file:/data/iwishlist.db`, `AUTH_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_APP_ID/SECRET`, `SMTP_HOST/PORT/USER/PASS`, `TRUST_PROXY=true`, `LOG_LEVEL`.

### 5.5 Multi-domain (sites)

One process and one database serve every configured domain. A **site** is a small config entry, not a separate deployment:

```jsonc
// SITES env var (JSON) or sites.json next to the app; the first entry is the default
[
  { "id": "iwishlist", "host": "iwishlist.app", "name": "iWishlist",  "locale": "en",
    "mailFrom": "iWishlist <hello@iwishlist.app>", "theme": "default" },
  { "id": "darujmi",   "host": "darujmi.sk",    "name": "darujmi.sk", "locale": "sk",
    "mailFrom": "darujmi.sk <ahoj@darujmi.sk>",    "theme": "default" }
]
```

| ID | Requirement | Pri |
|---|---|---|
| SITE-1 | The site is resolved from the request `Host` header (after the proxy) against the **allowlist** in `SITES`. Unknown hosts get a redirect to the default site. They are never echoed into links, emails, or OAuth callbacks, which prevents host-header injection. | M |
| SITE-2 | Brand name, logo, default locale, email sender, OG-image branding, and legal-page owner details come from the site config. No domain or brand string is hard-coded in code or templates. | M |
| SITE-3 | Running with a single site is the default case and needs nothing more than one entry. Adding a domain is a config change plus an nginx `server_name` and certificate, with no rebuild. | M |
| SITE-4 | **Shared data**: one user table and one set of lists across all sites. A list created on `darujmi.sk` also opens on `iwishlist.app/l/{code}`. | M |
| SITE-5 | Share URLs, emails, and `<link rel="canonical">` use the list's own `siteId`, so a Slovak owner's links always say `darujmi.sk` wherever they are viewed. | M |
| SITE-6 | Auth callbacks are built per site (`https://{host}/api/auth/callback/{provider}`), and every site's callback is registered with Google and Meta. Session cookies are host-only, so a user signs in separately on each domain, with the same account. | M |
| SITE-7 | `www.` variants redirect (301) to the bare host. That redirect happens in nginx. | M |
| SITE-8 | Per-site visual theme: `default`, `christmas`, or `auto` (seasonal by date; Christmas runs Dec 1 – Jan 6). The Christmas theme adds a festive palette, an animated snowfall background (respects reduced motion; visitors can switch the snow off), a parallax winter scene at the bottom (layered fir trees on snowy hills, a snowman) with Santa's sleigh crossing the sky now and then, and a footer snowdrift. | Done |

---

## 6. Deployment

The same build must run in both targets. The app speaks plain HTTP on `:3000` and never handles TLS itself.

**nginx terminates SSL** for every configured domain:
- One `server` block per site (or one block with several `server_name`s), with certificates from Let's Encrypt via certbot (HTTP-01, or DNS-01 when the box isn't reachable from the internet).
- Port 80 does only the ACME challenge plus a 301 to `https://`. `www.` hosts redirect to the bare domain.
- nginx proxies to the app with `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto` set. HSTS is set in nginx.
- The app sets `TRUST_PROXY=true` and trusts forwarded headers only from the proxy's address.
- nginx can run on the Proxmox host or in its own LXC in front of the app LXC, or as a service in `docker-compose.yml`. The config is the same in each case, and a template ships in `deploy/nginx/`.

### 6.1 Proxmox LXC (Node runtime)
- Debian 13 LXC, unprivileged, 1–2 vCPU, 1 GB RAM, 4 GB disk.
- Node 24 LTS installed from NodeSource. The app is built with Next.js `output: "standalone"`.
- systemd unit with `Restart=always`, a dedicated `iwishlist` user, `EnvironmentFile=/etc/iwishlist/env`, and the DB in `/var/lib/iwishlist/`.
- `scripts/deploy.sh` does pull, build, and restart (migrations apply on start). It is idempotent.

### 6.2 Docker
- Multi-stage image with a `node:24-slim` runtime and a non-root user. The healthcheck calls `/api/health`.
- One volume, `/data`, for the SQLite DB. Migrations run automatically when the app starts.
- `docker-compose.yml` defines the app, plus an optional nginx service (with certbot) for TLS. If nginx already runs on the host, the app container just publishes `127.0.0.1:3000`.

### 6.3 Backups (both targets)
- A nightly `sqlite3 .backup` (online and consistent) to a local backup dir, keeping 14 copies. Proxmox Backup Server snapshots of the LXC or volume add a second layer.
- Restore is documented and tested.

### 6.4 Third-party setup checklist
- **DNS**: A/AAAA records for each domain (and `www.`) pointing at nginx.
- **Google Cloud**: one OAuth client. Its consent screen (External, published) lists every domain as an authorised domain, with an authorised redirect per site: `https://iwishlist.app/api/auth/callback/google`, `https://darujmi.sk/api/auth/callback/google`.
- **Meta for Developers**: one Consumer app with the Facebook Login product, valid OAuth redirects for every site (`https://{host}/api/auth/callback/facebook`), every domain in App Domains, privacy-policy URL, data-deletion callback URL, and an app icon, switched to **Live** mode. `email` and `public_profile` need no app review. `fb:app_id` goes in the OG tags.
- Test previews with the Facebook Sharing Debugger before launch.

---

## 7. Success metrics
- Activation: at least 60% of new users create a list with 3 or more items within their first session.
- Sharing: at least 70% of lists are opened by at least one non-owner.
- Reservation: at least 40% of items on active lists are reserved by the event date.
- Reliability: 99.5% monthly uptime and zero double-reservations.
- Metrics are computed with ad-hoc queries against the local DB. There is no admin page and no external analytics.

---

## 8. Roadmap

| Phase | Scope |
|---|---|
| **MVP** | All **[M]** items: landing page with demo list; Google, Facebook, and email auth with in-place sign-in that completes the reservation; lists and items CRUD; access levels; anonymous reservations; Facebook sharing with OG previews; SK and EN; multi-domain sites (iwishlist.app + darujmi.sk); LXC and Docker deploy behind nginx; backups |
| **1.1** | **[S]** items: "Reserved by me", quantities, item share links, QR, reminders, duplicate and reopen lists, data export, share-code rotation |
| **Phase 2** | **[C]** items: item images and link previews, price ranges, templates, group gifting, calendar integration, magic links, owner notifications |

---

## 9. Decisions made while consolidating the source PRDs

| Topic | Conflict in sources | Decision |
|---|---|---|
| Name length | 64 vs 256 | **128** |
| Hosting | Apache vhost with `/var/www` folders | Replaced by **Proxmox LXC (Node + systemd) or Docker**, behind **nginx, which terminates SSL** |
| Domain | Only `darujmi.sk` | **iwishlist.app** is primary. `darujmi.sk` is a second, Slovak-defaulted site on the same backend. All domains are configurable (5.5). |
| DB | SQLite, Postgres, MariaDB, LevelDB, or Mongo | **SQLite, local**, via Drizzle |
| Stack | Vite SPA + Express, or SlimPHP | **Single Next.js app** (needed for SSR OG previews). The old client and server split is dropped. |
| Auth tokens | JWT for API | **DB-backed cookie sessions**, with no browser-facing API that needs JWT |
| Who can reserve | "logged-in only" vs guest name and email (current code) | **Signed-in only, no guest reservations** (confirmed). Sign-in friction is handled by the SSO requirements in 3.1. |
| Owner visibility of reservations | Undefined | **Spoiler protection** setting, on by default |
| List URL | `/abc123` vs `/list/abc123` | `/l/{code}`, which is short and avoids clashes with app routes |
| "Mark as expired" | Unclear naming | It is the manual **fulfilled** transition |

| Guest reservations | Open question Q1 | **No.** Every giver signs in, so the sign-in flow must be as smooth as possible (SSO-1 to SSO-9). |
| Item type icons | Open question Q2 | **Keep only if they add visual fidelity** to item cards. Tagged [S] and dropped if the design doesn't use them. |
| Demo list on landing page | Open question Q3 | **Yes.** It is the main way to show a first-time visitor what the app does (LAND-2). |
| Admin role | Open question Q4 | **No admin role, no admin UI.** The app stays at: register → create a list → share it, so nobody gets the same book or the same pair of shoes N times. Metrics come from direct DB queries. |

## 10. Open questions
None at the moment.

---

## 11. Implementation status (2026-11-30)

Built in the clean-slate rewrite (single Next.js 16 app):

- **Done (all [M] items):** sites/multi-domain with host allowlist; Google, Facebook and email auth with in-place sign-in sheet that finishes the reservation (SSO-1/2/3/6/8/9); dashboard; list wizard and editor; lifecycle incl. auto-expiry; access levels with signed unlock cookie; atomic reservations; Facebook-first sharing with privacy-safe OG cards; landing page with interactive demo list; legal pages; account export/delete; Meta data-deletion callback; nginx/LXC/Docker deployment with backups.
- **Done ([S]):** "Gifts I'm bringing", item quantities, QR codes, share-code rotation, duplicate/reopen, .ics reminder, reminder and removal emails (NOTIF-2/3), last-used provider (SSO-5), password + sign-in in one sheet (SSO-7), item type icons.
- **Deviations:** AUTH-6 shows a clear "use Google or email" message when Facebook returns no email, instead of asking for an email address. Passwords use scrypt rather than argon2id.
- **Not yet:** Google One Tap (SSO-4), per-item share buttons (SHARE-3; item anchors `#item-n` exist), Facebook preview re-scrape on edit (the OG image URL is versioned instead), Playwright e2e tests, all [C] items.

