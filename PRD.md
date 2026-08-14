# RentSmart Dubai — Product Requirements Document

## 1. Vision

RentSmart Dubai is a tenant-first web application that guides renters in
Dubai, UAE through the entire rental lifecycle: understanding their legal
rights around rent increases, registering their tenancy contract (Ejari),
planning cheque payments, tracking maintenance issues, and understanding
what's in their tenancy contract. The product is informational and
workflow-focused — it is not a legal service and does not replace RERA,
the Dubai Land Department (DLD), or a licensed lawyer.

## 2. Problem statement

Tenants in Dubai routinely face:

- Rent increase notices they cannot easily verify against Decree No. 43
  of 2013 ("RERA rent cap law").
- A confusing, largely offline Ejari registration process with unclear
  document requirements.
- Post-dated cheque (PDC) payment schedules that are easy to lose track
  of, with real financial penalties for bounced cheques.
- No lightweight way to log and track maintenance requests with their
  landlord/property manager.
- Long, dense tenancy contracts with clauses tenants don't have time or
  expertise to fully read.

## 3. Target users

- **Primary**: Expats and residents renting apartments/villas in Dubai,
  most of whom are non-native Arabic speakers (hence the 6-locale i18n
  requirement: en, ar, fa, hi, ru, de — reflecting Dubai's large tenant
  population from South Asia, Iran, Russia/CIS, and Europe).
- **Secondary**: First-time renters unfamiliar with UAE tenancy law.

## 4. Scope — Milestones

### M1 — RERA Rent Increase Calculator (killer feature) + Landing page
The single most valuable, shareable feature: instantly tells a tenant
whether their landlord's proposed increase is legal, and what the
maximum legal rent is, per Decree 43/2013. Ships with a public landing
page, SEO/OG metadata, FAQ structured data, and a shareable result card.

### M2 — Ejari Assistant
A step wizard (documents → details → upload → review → done) with a
document checklist, Supabase Storage uploads, and progress tracking to
demystify Ejari registration.

### M3 — Cheque Planner
Generates 1/2/4-cheque payment plans from an annual rent figure, tracks
due dates and status (upcoming/due soon/paid/overdue/bounced), and
presents a cashflow calendar.

### M4 — Maintenance Tracker
Tenants log maintenance issues with photos, category, and priority.
Requests move open → in_progress → done with SLA timers per priority
and escalation alerts when SLA is at risk or breached.

### M5 — AI Contract Review
Tenants upload a tenancy contract PDF; a server-only API route calls the
Anthropic Claude API to extract clauses, flag risky terms against Dubai
tenancy law norms, and present a risk report (low/medium/high).

## 5. Non-goals

- Not a payments processor — cheque tracking is informational, no money
  moves through the app.
- Not a legal advice service — all legal-adjacent outputs carry a visible
  disclaimer and point users to RERA / RDSC / licensed advisors.
- Not a full property listing/marketplace product.

## 6. Legal basis for the RERA calculator

Dubai Decree No. 43 of 2013 ("Determining Increase Ratios of Real
Estate Rent Values in the Emirate of Dubai") ties the maximum legal rent
increase to how far below the RERA average rental index the tenant's
current rent sits:

| Gap below market average | Max increase |
|---|---|
| Less than 10% | 0% |
| 10% – less than 20% | 5% |
| 20% – less than 30% | 10% |
| 30% – less than 40% | 15% |
| 40% or more | 20% |
| At or above market average | 0% (no increase permitted) |

Additionally, a landlord must give the tenant at least 90 days' written
notice before contract expiry for a rent increase (or other material
change) to take legal effect, unless the contract specifies otherwise.

This logic is implemented in `/lib/rera.ts` with 100% unit test coverage
of all five bands and boundary conditions.

## 7. Success metrics (qualitative, MVP stage)

- A tenant can get a legal verdict on their rent increase in under 60
  seconds with zero sign-up.
- All user-visible copy is available and grammatically correct in all 6
  supported locales, with correct RTL rendering for ar/fa.
- Core business logic (`/lib/rera.ts`) ships with 100% test coverage.
- The app builds and deploys cleanly to Vercel with no TypeScript errors.

## 8. Out of scope for this MVP

- Payment gateway integration for actual rent payment.
- Landlord-facing portal (the product is explicitly tenant-first).
- Native mobile apps (PWA installability covers the mobile use case).
