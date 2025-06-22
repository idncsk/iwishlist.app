# Product Requirements Document (PRD)

## Project Name
**darujmi.sk** – "Gift Me"

## Objective
Build a simple, secure, minimalistic web application to manage personal wish lists (for birthdays, Christmas, etc.), share them with friends/family, and let others anonymously pick gifts to avoid duplicate or unwanted presents.

## Target Audience
- Primary: People organizing events where they receive gifts (birthdays, weddings, baby showers)
- Secondary: Friends and family who want to give appropriate, desired gifts

## Platform & Hosting
* **Frontend**: Lightweight, minimal UI (using [shadcn/ui](https://ui.shadcn.com/)) with a clean, white/paper-like aesthetic
* **Backend**: Minimal, secure tech stack (Node.js or PHP + SQLite/PostgreSQL/MySQL – TBC)
* **Hosting Environment**:
   * Apache2 with `.htaccess`, `mod_rewrite`, and `mod_proxy` enabled
   * Public folder: `/var/www/darujmi.sk/web`
   * Private folder: `/var/www/darujmi.sk/private`
   * HTTPS required, with automatic HTTP→HTTPS redirection

## Core Features & User Stories

### 1. Authentication & User Management
* As a user, I can:
   * Register and login using:
      * Email + password (with email verification)
      * Google OAuth
      * Facebook OAuth
   * Reset my password via email
   * Delete my account (with confirmation)
   * Update my profile (name, email, notification preferences)

### 2. Dashboard
* Once logged in, users see:
   * List of all their **active** wish lists (`status:active`)
   * Below that, lists with status:
      * `fulfilled` (expired automatically or all items claimed)
      * `canceled` (manually closed)
   * A round "`+`" button (fixed position, bottom right) to create a new list
   * Simple stats (number of active lists, claimed items)
   * Clear empty state with guidance for new users

### 3. Wishlist Creation & Management
* Form inputs:
   * **Name** (max 64 chars, required)
   * **Description** (optional, max 256 chars)
   * **Occasion** (optional dropdown: Birthday, Wedding, Baby Shower, Christmas, Other)
   * **Expiration Date** (optional, YYYY-MM-DD calendar picker)
   * **Access Level**:
      * `public` (anyone with link can view, only logged-in users can pick)
      * `protected` (viewable by anyone with link, but requires password to pick)
      * `private` (only viewable with password, and requires login to pick)
   * **Items**:
      * Title (required, max 128 chars)
      * Description (optional, max 2048 chars)
      * Priority (optional: "Must have", "Nice to have", "If you insist")
      * Link (optional, for reference)
      * 10–15 items per list recommended (soft limit with warning above 20)

### 4. Wishlist Sharing & Interaction
* URL generated: short, typeable, secure (e.g., `darujmi.sk/list/abc123`)
* Sharing options:
   * Copy link button
   * Share buttons for:
     * Email (mailto link)
     * Facebook
     * Twitter/X
     * WhatsApp
   * QR code generation
* Recipient experience:
   * Can view all items in a clean list format
   * Can **select/reserve** one or more items (if logged in and access is permitted)
   * Once selected:
      * That item is **greyed out** / marked as reserved for others
      * No user-identifying info is shown to list creator or other users
      * User who selected receives confirmation and reminder options

### 5. Wishlist Controls (for owner)
* **Create** new list
* **Update** existing list details and items
* **Close** (manually cancel list)
* **Change Access Level** at any time
* **View Status** (how many items claimed, without revealing who claimed what)
* **Remove/Delete** list with confirmation
* **Duplicate** list to create a similar one for new occasion

### 6. List States & Transitions
* **Active**: Default state for new lists
* **Fulfilled**: 
  * Auto-transition when expiration date is reached
  * Auto-transition when all items are claimed (optional setting)
  * Manually marked as fulfilled by owner
* **Canceled**: Manually closed by owner

## Security & Privacy Requirements
* **Authentication Security**:
   * Strong password requirements
   * CSRF protection on all forms
   * Rate limiting on login attempts
   * Session timeout after inactivity
* **Data Privacy**:
   * Gift selection remains anonymous to list creator
   * No tracking of users beyond necessary functionality
   * Compliance with GDPR (privacy policy, data export, right to be forgotten)
* **Technical Security**:
   * Input validation on all user inputs
   * Output encoding to prevent XSS
   * Database query parameterization
   * Password hashes stored with bcrypt/argon2
   * Regular security updates for all dependencies

## Simplicity Requirements
* **User Interface**:
   * Clean, minimalist design with ample whitespace
   * Mobile-first responsive layout
   * Maximum 3 clicks to perform any core action
   * Clear, helpful error messages
   * Subtle animations for better UX
* **Technical Simplicity**:
   * Minimal dependencies
   * Easy to deploy & maintain
   * Focused feature set: **gift wish list with anonymous gift reservation**

## Performance Requirements
* Page load < 2 seconds on average connections
* First contentful paint < 1 second
* Responsive even on low-end devices
* Graceful offline handling

## Nice-to-Haves (Optional / Phase 2)
* Notifications:
  * When list is approaching expiration (to owner)
  * When an item is claimed (to owner, without revealing who)
  * Item claiming reminders (to claimer, 2 weeks before expiration)
* Item enhancements:
  * Upload/attach images
  * Price range indicators
  * External links integration (e.g., Amazon, with preview)
* List templates for common occasions
* Group gifting for expensive items
* Calendar integration (Google/Apple/Outlook)

## Out of Scope
* Chat or messaging functionality
* Comments on items
* Gift tracking
* Payments integration
* Delivery management
* Social networking features

## Technical Stack Recommendation
* **Frontend**: 
  * Vite + React + TypeScript
  * Tailwind CSS with shadcn/ui components
  * Simple state management (React Context or Zustand)
* **Backend**: 
  * Express.js (preferred) or SlimPHP 4
  * TypeScript (if using Node.js)
  * Validation using Zod or similar
* **Database**: 
  * MariaDB/MySQL
  * SQLite (for simplicity in small deployments)
* **Authentication**: 
  * Auth.js (Node.js) or Laravel Socialite (PHP)
  * JWT for API authentication

## URL Structure
* List View (public): `/list/{shortcode}`
* Auth: `/auth/login`, `/auth/register`, `/auth/reset`
* Dashboard: `/dashboard`
* List Management: `/lists/new`, `/lists/{id}/edit`
* API endpoints (if using SPA): under `/api/v1/...`

## Metrics & Success Criteria
* **User Engagement**:
  * Number of registered users
  * Number of active lists
  * Average items per list
  * Percentage of items claimed
* **Technical Metrics**:
  * Page load times
  * Error rates
  * API response times

## Accessibility Requirements
* WCAG 2.1 AA compliance
* Keyboard navigation support
* Screen reader compatibility
* Sufficient color contrast ratios
* Alternative text for all functional images

## Final Notes
The app should behave like a digital "gift registry" without any unnecessary complexity. Keep it fast, intuitive, and clean. No feature bloat. Focus on providing a delightful, frictionless experience that even non-technical users can navigate without assistance.
