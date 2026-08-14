# RentSmart Dubai

A tenant-first rental lifecycle web app for Dubai, UAE — RERA rent increase calculator, Ejari assistant, cheque planner, maintenance tracker, and AI contract review, in 6 languages (en, ar, fa, hi, ru, de) with full RTL support.

See [`PRD.md`](./PRD.md) for product scope and [`ARCHITECTURE.md`](./ARCHITECTURE.md) for technical decisions.

## Tech stack

Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS + shadcn/ui · Supabase (Postgres/Auth/Storage) · next-intl · Mapbox GL JS · Anthropic Claude API · TanStack Query · react-hook-form + Zod · Vitest

## Getting started

```bash
npm install
cp .env.local.example .env.local   # fill in real values, see below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/en`.

### Environment variables

Copy `.env.local.example` to `.env.local` and fill in:

| Variable | Required for | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Auth, Storage, all data-backed features | Supabase project settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin operations | Supabase project settings → API |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Map displays | [account.mapbox.com](https://account.mapbox.com/access-tokens/) |
| `ANTHROPIC_API_KEY` | AI Contract Review (`/contract-review`) | [console.anthropic.com](https://console.anthropic.com/settings/keys) |

The app builds and runs the RERA calculator, Ejari, and Cheque Planner features without any of these configured (Storage uploads fall back to local-only tracking); Contract Review requires `ANTHROPIC_API_KEY`.

### Database setup

Run the SQL migrations in `supabase/migrations/` in order against your Supabase project (via the SQL editor or `supabase db push`):

1. `0001_initial_schema.sql` — tables + RLS policies
2. `0002_seed_area_prices.sql` — RERA market-average seed data for 10 Dubai areas
3. `0003_storage_buckets.sql` — private Storage buckets for uploads

## Scripts

```bash
npm run dev            # start dev server
npm run build           # production build
npm run start            # run production build
npm run lint              # eslint
npm run typecheck         # tsc --noEmit
npm run test               # vitest run
npm run test:coverage      # vitest run --coverage
```

## Deploying

Deployable to Vercel with zero custom server code — set the environment variables above in the Vercel project settings and deploy.
