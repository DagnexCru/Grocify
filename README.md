# Grocify

A full-stack, **offline-first** mobile grocery list, budget planner, and shared household shopping app built with **Expo / React Native**, **Clerk Auth**, **Neon PostgreSQL**, **Drizzle ORM**, and **Expo Router API Routes**.

Designed for real-world grocery shopping — including Ethiopian households — with **ETB (Ethiopian Birr) budget tracking**, local units (`kg`, `liter`, `pcs`), local market categories (`Grains & Pulses`, `Spices`, `Household`), **strict group-based data isolation**, invite-code sharing, and resilient **offline sync**.

---

## Table of Contents

- [Why We Built Grocify](#why-we-built-grocify)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Why These Design Decisions Were Chosen](#why-these-design-decisions-were-chosen)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Running & Testing Workflows](#running--testing-workflows)
- [Deployment (EAS Hosting & APK Builds)](#deployment-eas-hosting--apk-builds)
- [Security Highlights](#security-highlights)
- [Offline vs. Online Matrix](#offline-vs-online-matrix)
- [License](#license)

---

## Why We Built Grocify

Most beginner grocery list apps stop at simple local CRUD — one shared global table, no authentication boundaries, no budget awareness, and total failure the moment mobile data drops inside a market.

**Grocify** was built to solve four real-world problems:

1. **Privacy & Data Isolation:** Every signed-in user must only see and mutate items inside groups they explicitly belong to (`403 Forbidden` otherwise).
2. **Collaborative Household Shopping:** Families and roommates should be able to share a single live list using a simple 6-character invite code — without leaking lists to uninvited users.
3. **Local Market Fit (Ethiopia):** Everyday shopping requires **ETB pricing**, real units (`pcs`, `kg`, `liter`), estimated vs. spent totals, and categories such as **Grains & Pulses**, **Spices**, and **Household**.
4. **Unreliable Connectivity:** Markets often have weak or zero internet. Checking off items, adjusting quantities, editing prices, and adding new items must work smoothly **offline** and sync automatically once connectivity returns.

---

## Key Features

### Authentication & Access Control
- **Clerk OAuth** sign-in with **Google**, **GitHub**, and **Apple** (`myapp://sso-callback` deep link recovery).
- Protected Expo Router navigation (`Stack.Protected` guards for `(auth)` vs. `(tabs)`).
- Server-side JWT verification (`@clerk/backend` `verifyToken`) on every API route.

### Group-Based Data Isolation & Family Sharing
- Auto-bootstrap personal **"My List"** group on first sign-in.
- **Create Group** for families, roommates, or events with a unique 6-character invite code (excluding ambiguous characters like `0/O/1/I`).
- **Join Group** by invite code (idempotent membership insertion).
- **Share Invite Code** via native OS share sheet (`Share.share`).
- **View Group Members** with Clerk display names, emails, avatars, and `owner` / `member` roles.
- **Leave Group** with confirmation dialog (protected so users cannot leave their only remaining list).
- Quick **Group Switcher Modal** from the `List` tab hero card, persisted across restarts with `expo-secure-store` (and `localStorage` on web).

### ETB Budget Tracker, Units & Local Categories
- Track **per-unit price in ETB** (required `> 0`) and **units** (`pcs`, `kg`, `liter`).
- Ethiopian market-ready categories: `Produce`, `Grains & Pulses`, `Spices`, `Dairy`, `Bakery`, `Pantry`, `Snacks`, `Household`.
- Real-time **Estimated Total (ETB)**, **Spent (ETB)**, **Remaining (ETB)**, and budget progress bar across `List` and `Insights`.
- **Edit Item Modal** to update name, quantity, ETB price, unit, category, and priority on existing pending items.
- **Inline Form Validation** on both `Planner` and `Edit Item` using shared validation logic.

### Offline-First Experience
- Local cache of groups, items (scoped per `groupId`), and pending mutations via `AsyncStorage`.
- **Optimistic UI** updates for adding, editing, toggling purchased, adjusting quantity (`+` / `-`), deleting, and clearing completed items.
- Persistent **Offline Mutation Queue** that maps temporary client IDs (`offline-...`) to real server IDs during sequential replay.
- **Android/iOS/Web network error detection** (including `java.net.ConnectException`) and a **5-second `AbortController` timeout** so controls never hang.
- Clear **Offline / Pending Sync banner** with one-tap **Sync** and **Pull-to-Refresh** across all three tabs (`List`, `Planner`, `Insights`).
- Offline cache is **wiped on sign-out** so switching accounts on a shared phone never exposes previous user data.

### UI, Monitoring & Code Quality
- **NativeTabs** navigation (`List`, `Planner`, `Insights`) with **NativeWind** semantic Light & Dark mode design tokens.
- **Sentry** error tracking (`@sentry/react-native`) plus a custom theme-matched **Feedback Modal** (`Sentry.captureFeedback`).
- Clean refactored architecture with shared `types/`, `constants/`, `validation/`, `api-client`, `group-storage`, modal components, and server repositories.
- Automated unit tests using Node's built-in test runner (`node --test`).

---

## Architecture

### System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Mobile / Web Client (Expo SDK 58 + React Native)"]
        UI["Screens & Components<br/>(List · Planner · Insights · Auth)"]
        Store["Zustand Store<br/>(src/store/grocery-store.ts)"]
        API_Client["API Client<br/>(api-client.ts · Bearer Token + 5s Timeout)"]
        Cache["Offline Cache & Queue<br/>(offline-cache.ts · AsyncStorage)"]
        Storage["Active Group Persistence<br/>(group-storage.ts · SecureStore / localStorage)"]
        Sentry["Sentry SDK & Custom Feedback Modal"]
    end

    subgraph Auth["Authentication"]
        Clerk["Clerk OAuth<br/>(Google · GitHub · Apple)"]
    end

    subgraph Server["EAS Hosting (Cloudflare Workers Runtime)"]
        Routes["Expo API Routes<br/>(src/app/api/**/+api.ts)"]
        Helpers["Auth & Membership Guards<br/>(requireAuth · resolveAuthorizedGroupId)"]
        Repos["Repositories<br/>(groups.repo.ts · items.repo.ts)"]
    end

    subgraph DB["Cloud Database"]
        Neon["Neon PostgreSQL<br/>(Drizzle ORM)"]
    end

    UI --> Store
    UI --> Sentry
    UI <--> Clerk
    Store <--> Cache
    Store <--> Storage
    Store --> API_Client
    Clerk -. "JWT Bearer Token" .-> API_Client
    API_Client -- "HTTPS" --> Routes
    Routes --> Helpers
    Helpers -- "verifyToken / getUserList" --> Clerk
    Helpers --> Repos
    Repos --> Neon
```

### Offline Mutation & Sync Flow

```mermaid
sequenceDiagram
    participant U as User
    participant S as Zustand Store
    participant C as AsyncStorage (Cache & Queue)
    participant A as Expo API Routes
    participant D as Neon PostgreSQL

    U->>S: Add / Edit / Toggle / +/- Quantity
    S->>S: Optimistic UI update (instant)
    S->>C: Persist updated items cache
    S->>A: Send request (5s AbortController timeout)
    alt Online & Authorized
        A->>D: Mutate row (scoped by group_id)
        D-->>A: Saved row
        A-->>S: 200/201 JSON response
        S->>C: Save synced items cache
    else Offline / ConnectException / Timeout
        A--xS: Network error
        S->>C: Enqueue mutation in pendingQueue
        S-->>U: Show "Offline mode · pending sync" banner
    end
    U->>S: Tap "Sync" or Pull-to-Refresh
    S->>C: Read pendingQueue in order
    S->>A: Replay mutations (maps tempId -> server id)
    A->>D: Persist queued changes
    S->>C: Clear succeeded queue items & refresh cache
```

---

## Why These Design Decisions Were Chosen

| Decision | Why It Was Chosen |
| :--- | :--- |
| **Expo Router (`src/app/`) + API Routes (`+api.ts`)** | One unified TypeScript codebase for mobile screens, web, and serverless backend endpoints — zero context switching between separate repos. |
| **Group-based isolation instead of `user_id`-only** | A `groups` + `group_members` join table supports both private personal lists (`"My List"`) and shared household lists with zero schema rewrite later. |
| **Nullable `group_id` on legacy `grocery_items` + strict API scoping** | Safely migrates existing rows in PostgreSQL without failing `drizzle-kit push`, while keeping legacy rows completely hidden because every query enforces `WHERE group_id = <authorized>`. |
| **Integer `price_etb` (`>= 0`)** | Avoids floating-point rounding errors (e.g., `0.1 + 0.2`) and matches how Ethiopian Birr prices are entered in everyday markets. |
| **`AsyncStorage` for offline cache vs. `SecureStore`** | `SecureStore` is used for sensitive/small values (Clerk tokens, `activeGroupId`). `AsyncStorage` handles larger JSON grocery lists and the offline queue without Android keystore size limits. |
| **5-second `AbortController` timeout + Android error matching** | Prevents buttons (`+` / `-`, checkbox) from freezing when Android's OkHttp throws `java.net.ConnectException` or hangs on a weak connection. |
| **Shared `types/`, `constants/`, `validation/`, `grocery-math.ts`** | Eliminates circular dependencies and DRY violations across `Planner`, `EditItemModal`, `Insights`, server repositories, and unit tests. |
| **Repository pattern (`groups.repo.ts`, `items.repo.ts`)** | Keeps API route handlers focused on HTTP validation/status codes while isolating Drizzle queries for maintainability. |
| **Node built-in `node:test` for unit tests** | Runs pure TypeScript logic tests in ~250ms with zero extra test framework dependencies. |

---

## Tech Stack

- **Framework:** Expo SDK 58 (`~58.1.2`), React Native `0.88.2`, React `19.3.0`
- **Navigation:** Expo Router `~58.0.35` (`NativeTabs`, typed routes, React Compiler enabled)
- **Styling:** NativeWind `^4.2.7` + Tailwind CSS `^3.4.19` (semantic Light/Dark CSS variables)
- **State Management:** Zustand `^5.1.0`
- **Offline Storage:** `@react-native-async-storage/async-storage` & `expo-secure-store`
- **Authentication:** `@clerk/expo` `^4.18.5` & `@clerk/backend` `^3.39.0`
- **Database:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM `^0.45.4`
- **Monitoring:** `@sentry/react-native` `^8.39.0`
- **Hosting & Builds:** EAS Hosting (`web.output: "server"`) & EAS Build (`development`, `preview`, `production`)
- **Testing & Quality:** TypeScript `~6.0.3`, ESLint (`eslint-config-expo`), `node:test`

---

## Project Structure

```text
Grocify/
├── assets/                                  # App icons, splash screen, hero images
├── drizzle/                                 # Drizzle Kit migration files
├── scripts/                                 # Helper scripts (e.g. seed-grocery.cjs)
├── tests/
│   └── grocery-logic.test.ts                # Unit tests (validation, network errors, math)
├── src/
│   ├── app/
│   │   ├── _layout.tsx                      # Root layout (ClerkProvider, Sentry, workspace lifecycle)
│   │   ├── sso-callback.tsx                 # OAuth redirect recovery screen
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   └── sign-in.tsx                  # Google / GitHub / Apple sign-in
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx                  # NativeTabs (List, Planner, Insights)
│   │   │   ├── index.tsx                    # List tab (offline banner, sync, pull-to-refresh)
│   │   │   ├── planner.tsx                  # Planner tab (pull-to-refresh)
│   │   │   └── insights.tsx                 # Insights tab (profile, groups, ETB budget, feedback)
│   │   └── api/
│   │       ├── items/
│   │       │   ├── index+api.ts             # GET / POST items (group-scoped)
│   │       │   ├── [id]+api.ts              # PATCH / DELETE item (membership-checked)
│   │       │   └── clear-purchased+api.ts   # POST clear completed items in group
│   │       └── groups/
│   │           ├── index+api.ts             # GET / POST groups
│   │           ├── join+api.ts              # POST join group by invite code
│   │           └── [id]/
│   │               ├── members+api.ts       # GET group members (Clerk profile lookup)
│   │               └── leave+api.ts         # POST leave group
│   ├── components/
│   │   ├── TabScreenBackground.tsx
│   │   ├── groups/
│   │   │   ├── GroupSwitcherModal.tsx
│   │   │   ├── CreateGroupModal.tsx
│   │   │   ├── JoinGroupModal.tsx
│   │   │   └── GroupMembersModal.tsx
│   │   ├── list/
│   │   │   ├── ListHeroCard.tsx
│   │   │   ├── PendingItemCard.tsx
│   │   │   ├── EditItemModal.tsx
│   │   │   └── CompletedItems.tsx
│   │   ├── planner/
│   │   │   ├── PlannerHeroImage.tsx
│   │   │   └── PlannerFormCard.tsx
│   │   └── insights/
│   │       ├── UserProfile.tsx
│   │       ├── GroupSharingCard.tsx
│   │       ├── InsightsStatsSection.tsx
│   │       ├── InsightsCategorySection.tsx
│   │       ├── InsightsPrioritySection.tsx
│   │       ├── ClearCompletedButton.tsx
│   │       └── SentryFeedbackButton.tsx
│   ├── constants/
│   │   └── grocery.ts                       # Categories, units, priorities, icons, colors
│   ├── types/
│   │   └── grocery.ts                       # Shared domain TypeScript types
│   ├── store/
│   │   └── grocery-store.ts                 # Zustand state, optimistic actions, offline sync
│   └── lib/
│       ├── api-client.ts                    # Fetch wrapper, Bearer auth, 5s timeout, isNetworkError
│       ├── group-storage.ts                 # activeGroupId persistence (SecureStore / localStorage)
│       ├── offline-cache.ts                 # AsyncStorage cache & offline mutation queue
│       ├── grocery-math.ts                  # Pure normalizers & ETB budget stats calculator
│       ├── clerkError.ts                    # User-friendly Clerk error mapper
│       ├── validation/
│       │   └── grocery.ts                   # Shared form validation helper
│       └── server/
│           ├── api-helpers.ts               # requireAuth, getClerkClient, resolveAuthorizedGroupId
│           ├── groups.repo.ts               # Group DB queries & invite code generation
│           ├── items.repo.ts                # Group-scoped item DB queries
│           ├── db-actions.ts                # Barrel re-export of repositories
│           └── db/
│               ├── client.ts                # Neon + Drizzle client
│               └── schema.ts                # PostgreSQL schema
├── app.json
├── eas.json
├── drizzle.config.ts
├── global.css
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## Database Schema

Defined in [`src/lib/server/db/schema.ts`](src/lib/server/db/schema.ts):

- **`groups`**: `id` (PK), `name`, `invite_code` (unique), `created_by`, `created_at`
- **`group_members`**: `id` (PK), `group_id` (FK → `groups.id`, cascade delete), `user_id`, `role` (`"owner" | "member"`), `joined_at`
  - Unique index on `(group_id, user_id)` prevents duplicate memberships.
  - Index on `user_id` speeds up user group lookups.
- **`grocery_items`**: `id` (PK), `group_id` (FK → `groups.id`, cascade delete), `created_by`, `name`, `category`, `quantity`, `unit` (`"pcs" | "kg" | "liter"`), `price_etb` (integer), `purchased`, `priority` (`"low" | "medium" | "high"`), `updated_at`
  - Index on `group_id` speeds up isolated list queries.

---

## API Reference

All endpoints require `Authorization: Bearer <Clerk JWT>`. Unauthenticated requests return `401 Unauthorized`; unauthorized group access returns `403 Forbidden`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/groups` | List user's groups (auto-creates `"My List"` on first visit) |
| `POST` | `/api/groups` | Create a new shared group with a unique 6-character invite code |
| `POST` | `/api/groups/join` | Join an existing group by `{ inviteCode }` |
| `GET` | `/api/groups/[id]/members` | List group members & roles (enriched via Clerk Backend API) |
| `POST` | `/api/groups/[id]/leave` | Leave a group (blocked with `400` if it is the user's only list) |
| `GET` | `/api/items?groupId=...` | List grocery items for an authorized group |
| `POST` | `/api/items` | Create a new item (`name`, `category`, `quantity`, `unit`, `price_etb`, `priority`, `groupId`) |
| `PATCH` | `/api/items/[id]` | Update item fields (`name`, `category`, `priority`, `quantity`, `unit`, `price_etb`, `purchased`) |
| `DELETE` | `/api/items/[id]` | Delete a single item (verifies group membership first) |
| `POST` | `/api/items/clear-purchased` | Delete all purchased items inside the specified `groupId` |

---

## Getting Started

### Prerequisites
- **Node.js** `22.6+` (Node `25.x` recommended for native `node --test` TypeScript execution)
- A **Clerk** application with OAuth providers enabled
- A **Neon** PostgreSQL database
- *(Optional)* A **Sentry** project for error tracking & feedback

### 1. Clone & Install

```bash
git clone https://github.com/DagnexCru/Grocify.git
cd Grocify
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root (never commit this file):

```env
DATABASE_URL=postgresql://...
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
EXPO_PUBLIC_SENTRY_DSN=https://...
SENTRY_AUTH_TOKEN=...

# Leave unset for local dev (uses local Metro API routes).
# Set in EAS Environment Variables for standalone APK builds:
# EXPO_PUBLIC_API_URL=https://<your-eas-hosting-url>.expo.app
```

### 3. Configure Clerk Redirect URL
In your **Clerk Dashboard**, add the app scheme callback to your allowed redirect URLs:

```text
myapp://sso-callback
```

### 4. Push the Database Schema

```bash
npm run db:push
```

---

## Running & Testing Workflows

### Option A — Quick Testing with Expo Go
Because `expo-dev-client` is installed, pass `--go` to force Expo Go mode:

```bash
npx expo start --go -c
```

Scan the QR code from inside the **Expo Go** app. *(Use `--tunnel` if your phone and laptop are not on the same Wi-Fi network.)*

### Option B — Cloud Development Build (Recommended for ongoing dev)
1. Build once (or reuse a cached build with `build:dev`):
   ```bash
   npx eas-cli@latest build --platform android --profile development
   # Shortcut for future runs:
   npx eas-cli@latest build:dev
   ```
2. Install the APK on your Android device, then run:
   ```bash
   npx expo start --dev-client
   ```

### Quality Checks

```bash
npm test            # Run unit tests (node --test)
npx tsc --noEmit    # TypeScript strict typecheck
npx expo lint       # ESLint check
```

---

## Deployment (EAS Hosting & APK Builds)

### 1. Configure EAS Environment Variables
In **expo.dev → Project → Environment variables**, set the following for `preview` (and `production` when ready):

| Variable | Visibility | Used By |
| :--- | :--- | :--- |
| `DATABASE_URL` | **Sensitive** *(not Secret — EAS Hosting requires Sensitive/Plain text)* | EAS Hosting API routes |
| `CLERK_SECRET_KEY` | **Sensitive** | EAS Hosting API routes |
| `EXPO_PUBLIC_API_URL` | **Plain text** | Mobile APK |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | **Plain text** | Mobile APK |
| `EXPO_PUBLIC_SENTRY_DSN` | **Plain text** | Mobile APK |
| `SENTRY_AUTH_TOKEN` | **Sensitive** | EAS Build source maps |

### 2. Deploy API Routes to EAS Hosting

```bash
npx expo export --platform web
# Dynamic preview URL:
npx eas-cli@latest deploy --environment preview
# Or permanent production URL:
npx eas-cli@latest deploy --prod
```

> **Tip:** `eas deploy --environment preview` generates a new random URL each run. Using `eas deploy --prod` keeps a single permanent URL so you don't need to update `EXPO_PUBLIC_API_URL` and rebuild the APK after every backend update.

### 3. Build a Standalone Android APK (`preview`)

```bash
npx eas-cli@latest build --platform android --profile preview
```

---

## Security Highlights

- Every API route verifies a **Clerk JWT Bearer token** (`401` if missing or invalid).
- Every item read/mutation checks **`group_members` membership** (`403 Forbidden` if not a member).
- `PATCH` and `DELETE /api/items/[id]` look up the item's `group_id` server-side before mutating — guessing another user's item UUID cannot leak or modify data.
- Sign-out clears in-memory Zustand state, persisted `activeGroupId`, and all `AsyncStorage` offline caches.
- Server secrets (`DATABASE_URL`, `CLERK_SECRET_KEY`) never enter the client bundle.

---

## Offline vs. Online Matrix

| Feature | Works Offline? | Notes |
| :--- | :---: | :--- |
| View cached groups, items & ETB budget | Yes | Instant load from `AsyncStorage` |
| Add new item (`Planner`) | Yes | Optimistic UI + queued for sync |
| Quantity (`+` / `-`) & Check/Uncheck | Yes | Optimistic UI + queued for sync |
| Edit item, Delete, Clear Completed | Yes | Optimistic UI + queued for sync |
| Pull-to-Refresh / Sync pending changes | Online | Replays `pendingQueue` to Neon DB |
| Sign In / Sign Up (Clerk OAuth) | Online | Existing session persists offline |
| Create / Join / Leave Group & View Members | Online | Requires server/Clerk verification |

---

## License

This project is licensed under the terms of the [LICENSE](LICENSE) file.
