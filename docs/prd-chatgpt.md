# Product Requirements Document (PRD)

## Project Name

**darujmi.sk** – "Gift Me"

## Objective

Build a simple, secure, minimalistic web application to manage personal wish lists (for birthdays, Xmas, etc.), share them with friends/family, and let others anonymously pick gifts to avoid duplicate or unwanted presents.

---

## Platform & Hosting

* **Frontend**: Lightweight, minimal UI (e.g., using [shadcn/ui](https://ui.shadcn.com)) with a clean, white/paper-like aesthetic.
* **Backend**: Minimal, secure tech stack (Node.js or PHP + SQLite/PostgreSQL/MySQL – TBC)
* **Hosting Environment**:

  * Apache2 with `.htaccess`, `mod_rewrite`, and `mod_proxy` enabled
  * Public folder: `/var/www/darujmi.sk/web`
  * Private folder: `/var/www/darujmi.sk/private`

---

## User Stories

### 1. Registration & Login

* As a user, I can:

  * Register and login using:

    * Email + password
    * Google OAuth
    * Facebook OAuth

### 2. Dashboard

* Once logged in, users see:

  * List of all their **active** wish lists (`status:active`)
  * Below that, lists with status:

    * `fulfilled` (expired automatically)
    * `canceled` (manually closed)
  * A round "`+`" button at the top to create a new list

### 3. Wishlist Creation

* Form inputs:

  * **Name** (max 64 chars)
  * **Description** (optional, max 256 chars)
  * **Expiration Date** (optional, YYYY-MM-DD)
  * **Access Level**:

    * `public` (anyone with link can view, only logged-in users can pick)
    * `protected` (viewable by anyone with link, but requires password to pick)
  * **Items**:

    * Title (required)
    * Description (optional, max 2048 chars)
    * 10–15 items per list recommended

### 4. Wishlist Sharing & Interaction

* URL generated: short, typeable, secure (e.g., `darujmi.sk/abc123`)
* Sharing buttons:

  * Email
  * Facebook
  * Twitter/X
* Recipient sees list:

  * Can view all items
  * Can **select** one item (if logged in and access is permitted)
  * Once selected:

    * That item is **greyed out** / marked as unavailable
    * No user-identifying info is shown to list creator or other users

### 5. Wishlist Controls (for owner)

* **Create**
* **Update**
* **Close** (manually cancel list)
* **Change Access Level**
* **Mark as Expired** (rename TBD)
* **Remove/Delete**

### 6. Expiry Logic

* When current date > `expirationDate`:

  * List auto-transitions to `fulfilled`

---

## Security & Simplicity Requirements

* Must be **secure**:

  * No unauthenticated item claiming
  * Tokens, CSRF protection, input validation
  * Password hashes stored with bcrypt/scrypt/argon2
* Must be **simple**:

  * Minimal dependencies
  * Easy to deploy & maintain
  * Does one thing well: **gift wish list with anonymous gift reservation**

---

## Nice-to-Haves (Optional / Phase 2)

* Notifications when list expires (to owner)
* Item claiming reminders (to claimer)
* Editable item images or external links (e.g., Amazon)

---

## Out of Scope

* Chat, comments, gift tracking, payments, or delivery management.

---

## Technical Stack Recommendation (TBD)

* **Frontend**: Vite + React + Tailwind (with shadcn/ui)
* **Backend**: Express.js or SlimPHP (depends on hosting stack preference)
* **DB**: SQLite (for simplicity) or PostgreSQL
* **Auth**: Passport.js (OAuth2 + email/password) or Laravel Socialite (if PHP)

---

## URL Structure

* List View (public): `/abc123`
* Auth: `/login`, `/register`, `/logout`
* Dashboard: `/dashboard`
* API endpoints (if using SPA): under `/api/v1/...`

---

## Final Notes

> The app should behave like a digital "gift registry", but without any of the tacky over-engineered junk. Keep it fast, dead-simple, and clean. No feature bloat. Grandma should be able to use it without calling for help.

---
