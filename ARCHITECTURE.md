# RentSmart Dubai — Architecture

## Tech stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15, App Router, TypeScript strict mode |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix primitives) |
| Data / Auth / Storage | Supabase (Postgres, Auth, Storage) |
| i18n | next-intl — locales: en, ar, fa, hi, ru, de; RTL for ar/fa |
| Forms | react-hook-form + Zod resolvers |
| Server state | TanStack Query |
| Maps | Mapbox GL JS |
| AI | Anthropic Claude API (server-only) |
| Tests | Vitest + React Testing Library |
| Deploy target | Vercel |

## Project structure

```
app/
  [locale]/                 # all routes are locale-scoped (next-intl "always" prefix)
    layout.tsx               # root <html>/<body>, fonts, providers, header/footer
    page.tsx                 # landing page
    calculator/page.tsx      # M1: RERA calculator + FAQ + SEO/OG
    ejari/                   # M2: Ejari Assistant wizard
    cheques/                 # M3: Cheque Planner
    maintenance/             # M4: Maintenance Tracker
    contract-review/         # M5: AI Contract Review
  api/
    contract-review/route.ts # server-only route calling Anthropic
components/
  ui/                       # shadcn/ui primitives (generated, lightly themed)
  layout/                   # header, footer, locale switcher
  calculator/, ejari/, cheques/, maintenance/, contract/  # feature UI
  providers/                # TanStack Query provider
lib/
  rera.ts (+ rera.test.ts)  # M1 business logic — pure functions, 100% coverage
  ejari.ts                  # M2 business logic (checklist/progress)
  cheques.ts                # M3 business logic (plan generation, status)
  maintenance.ts            # M4 business logic (SLA timers)
  area-prices.ts            # static market-average dataset (mirrors DB seed)
  constants.ts              # shared enums (areas, unit types, categories…)
  schemas.ts                # Zod schemas for all forms/API input
  supabase/                 # client.ts (browser), server.ts (RSC/server actions),
                             # middleware.ts (session refresh), types.ts (DB types)
i18n/
  routing.ts, navigation.ts, request.ts
messages/                   # en.json, ar.json, fa.json, hi.json, ru.json, de.json
supabase/migrations/        # SQL schema, RLS policies, seed data, storage buckets
middleware.ts                # composes next-intl + Supabase session refresh
```

## Why Server Components by default

Every page is a Server Component unless it needs interactivity (forms,
client-side state, browser-only APIs like `navigator.share`). This keeps
the client JS bundle small and lets us fetch Supabase data directly in
RSCs without waterfalls. `"use client"` is used only in leaf components:
forms, the locale switcher, the result card (uses `navigator.share`),
wizard steps, calendars.

## Business logic isolation

All domain rules live in `/lib` as framework-agnostic, pure(ish)
TypeScript — no React, no Supabase calls inside `rera.ts`, `ejari.ts`,
`cheques.ts`, or `maintenance.ts`. This is what makes 100% unit-test
coverage of the RERA calculator possible without mocking a database or
rendering a component tree. UI components call these functions and are
responsible only for presentation and I/O (Supabase reads/writes, form
state).

## Data model & RLS

Eight tables, all with Row Level Security enabled:

- `profiles` — 1:1 with `auth.users`, auto-created via trigger on signup.
- `properties` — landlord-entered property records.
- `tenancies` — a tenant's lease terms (rent, dates, linked property).
- `cheques` — individual post-dated cheques belonging to a tenancy.
- `maintenance_requests` — issue reports with category/priority/status.
- `ejari_tasks` — wizard state + uploaded document references.
- `contract_reviews` — uploaded contract + AI-generated risk report.
- `area_prices` — public read-only reference data (RERA market averages
  for 10 popular Dubai areas), seeded via migration.

Every tenant-owned table uses the same RLS pattern:
`auth.uid() = tenant_id` (or `owner_id` for `properties`) for
select/insert/update/delete. `area_prices` is public-read since it's
non-sensitive reference data used by the anonymous calculator.

Migration `0004_role_and_notifications.sql` adds:
- `profiles.role` (`tenant` | `landlord`), settable at signup or in
  Account settings, plus additive landlord read-only RLS policies on
  `tenancies`/`maintenance_requests` scoped to properties they own.
- `notifications` — owner-only (`auth.uid() = user_id`) in-app
  notifications for cheques due soon/overdue and maintenance requests
  approaching/past their SLA.

## Auth

Real Supabase Auth (email+password, optional Google OAuth) via
`@supabase/ssr`. `middleware.ts` composes next-intl's locale middleware
with a Supabase session refresh + route guard: unauthenticated requests
to `/ejari`, `/cheques`, `/maintenance`, `/dashboard`, `/account`, or
`/landlord/*` are redirected to `/auth/login?next=...`. `lib/actions/auth.ts`
holds the server actions (`loginAction`, `signupAction`, `logoutAction`,
`signInWithGoogleAction`); `app/auth/callback/route.ts` completes the
OAuth code exchange. Profile rows are created by the existing
`handle_new_user` trigger (now also reading `role` out of signup
metadata) — the app never inserts into `profiles` directly on signup.

## In-app notifications — design choice

The task allowed either a stored table populated by `pg_cron`/a trigger,
or reminders computed live/derived in the UI. This app uses a **stored
`notifications` table, populated by an idempotent Postgres function**
(`refresh_notifications_for_user`, in migration 0004) rather than
`pg_cron`, for two reasons:
1. `pg_cron` scheduling reliability/availability varies by Supabase plan
   and cannot be verified from this sandbox (no direct DB access —
   migrations are applied by the user via the SQL Editor). A function
   invoked from the app is guaranteed to run.
2. Calling the function is cheap and idempotent (`not exists (... where
   related_id = ... and type = ...)` guards), so it's invoked on every
   notifications-bell load (client-side, via `supabase.rpc(...)`) — this
   keeps reminders fresh without depending on a scheduled job, while
   still being a real persisted table (so "read" state survives across
   sessions/devices, unlike a purely derived-at-render list).

The due-soon/overdue thresholds are duplicated as pure, unit-tested
TypeScript in `lib/notifications.ts` (mirroring the SQL) so the logic is
independently testable; the SQL function is the source of truth for what
actually gets stored.

## Storage

Three private Supabase Storage buckets, each scoped by a
`{auth.uid()}/...` path prefix and enforced via storage RLS policies:
`ejari-documents`, `maintenance-photos`, `tenancy-contracts`.

## AI Contract Review (M5)

`app/api/contract-review/route.ts` is a server-only Route Handler. It:
1. Validates the request body with Zod.
2. Reads `ANTHROPIC_API_KEY` from `process.env` (never sent to the
   client — no `NEXT_PUBLIC_` prefix).
3. Calls the Anthropic Messages API with the contract text/PDF to
   extract clauses, flag risks, and produce recommendations.
4. Persists the result to `contract_reviews` using the request-scoped
   Supabase server client (RLS-enforced — the row is owned by the
   authenticated tenant).

The Claude API key is never imported into any file marked `"use client"`.

## i18n architecture

- `i18n/routing.ts` defines the 6 locales and marks `ar`/`fa` as RTL via
  `isRtl()`.
- `middleware.ts` runs next-intl's routing middleware (locale detection,
  `/en`, `/ar`, … prefixes always present) and also refreshes the
  Supabase auth session cookie.
- `app/[locale]/layout.tsx` sets `<html lang dir>` per request and loads
  either Inter (LTR) or IBM Plex Sans Arabic (RTL) via `next/font/google`,
  switched with a CSS attribute selector (`html[dir="rtl"]`).
- Every user-visible string is a `next-intl` message key — see
  `messages/en.json` as the source-of-truth shape mirrored in the other
  5 locale files.
- Components prefer logical Tailwind utilities (`ms-*`, `me-*`, `text-start`,
  `rtl:rotate-180` for directional icons) over `ml-*`/`mr-*` so RTL layout
  flips correctly without per-locale overrides.

## Testing strategy

- `lib/rera.ts` — exhaustive Vitest suite covering all 5 legal bands,
  every percentage boundary, notice-period edge cases (exact 90-day
  boundary, 89 days, missing notice, custom required days), rent at/above
  market, and share-card shape. 100% statement/branch/function/line
  coverage enforced via `npm run test:coverage`.
- Additional `/lib` modules (`ejari.ts`, `cheques.ts`, `maintenance.ts`)
  are structured the same way (pure functions) to keep them equally
  testable as the product grows.

## Deployment

Standard `next build` output, deployable to Vercel with zero custom
server code. Required environment variables are documented in
`.env.local.example`. Supabase migrations in `supabase/migrations/` are
plain SQL, runnable via `supabase db push` or the Supabase SQL editor.
