# Voyara — Premium Travel & Tourism Booking Platform

A complete full-stack demo platform for curated trips: browse destinations and
packages, book with live seat counts, pay through a **fully simulated** demo
checkout, download a PDF confirmation, manage everything from a user dashboard,
and run operations from a role-protected admin console with analytics.

> **Demo disclaimer** — Voyara is a demonstration build. All payments are
> simulated on purpose: no payment gateway is integrated, no real card/UPI/NetBanking
> credentials are ever collected or transmitted (the checkout has no credential
> inputs at all), and every revenue figure in the admin panel is clearly labelled
> *demo*. Seeded reviews, coupons, bookings and profiles are marked as sample data.

---

## Stack

| Layer     | Choice |
|-----------|--------|
| Framework | Next.js 16 (App Router, TypeScript, Turbopack) |
| Styling   | Tailwind CSS v4 + custom design tokens, Framer Motion / GSAP scroll effects, Lucide icons |
| Charts    | Recharts (admin analytics) |
| Maps      | Leaflet (dynamic client component, bundled dark basemap) |
| Database  | Supabase (PostgreSQL) + Prisma 7 driver adapter (`@prisma/adapter-pg`) |
| Auth      | Custom email/password with JWT session cookie (HttpOnly, SameSite=Lax), bcrypt, role gate `CUSTOMER` / `ADMIN` |
| PDF       | pdfkit (booking confirmation) |
| Validation| Zod on every mutating API route; prices & seat counts always recomputed server-side |

## Design — cinematic edition

The frontend follows a premium, cinematic travel-brand direction (dark navy
canvas, editorial uppercase display type, coral accents, full-bleed
photography):

- **Palette** (`@theme` in `src/app/globals.css`): `night`/`night-2` page
  canvas, `deep` nav/footer, `surface`/`surface-2` cards, `line` hairlines,
  `paper`/`paper-2`/`muted` text, `coral` accent. Legacy light tokens remain
  defined for the admin console, which keeps its light theme.
- **Type**: **Archivo** (display, 800–900 uppercase), **Inter** (body),
  **Fraunces** (editorial italic accents). Utilities: `.display`,
  `.display-cinematic`, `.serif`, `.eyebrow`.
- **Homepage**: full-screen destination **slideshow hero** (crossfades,
  numbered slide rail with autoplay progress, three editorial feature
  blocks), `TOP TRAVEL JOURNEYS` four-card row, `JOURNEY BEYOND THE
  ORDINARY` storytelling section with a working showreel modal, packages,
  categories, GSAP showcase, travel styles, why-us, testimonials, stats and
  a contact band.
- **Navbar**: transparent over the hero → dark glass on scroll, uppercase
  letterspaced links with a coral active underline, live search with date +
  travellers, mobile drawer.
- **Routes added**: `/gallery` (masonry destination & package photography)
  and `/reviews` (labelled sample reviews). Explore, destinations, packages,
  detail pages, auth, booking/checkout and the customer dashboard all share
  the same dark system; forms stay fully usable.

## Quick start (Supabase)

```bash
npm install            # runs `prisma generate` via postinstall

# 1. create a Supabase project and fill .env (see .env.example) —
#    DATABASE_URL (pooler :6543), DIRECT_URL (:5432), AUTH_SECRET,
#    NEXT_PUBLIC_APP_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

# 2. apply schema migrations + seed demo data (needs DIRECT_URL/DATABASE_URL)
npm run db:deploy      # prisma migrate deploy → Supabase
npm run db:seed        # seed demo content (needs SEED_* passwords in .env)

# 3. run the app
npm run dev            # development → http://localhost:3000
npm run build && npm start   # production
```

Environment is read from `.env` (see `.env.example`). Never commit real
secrets; `.env.example` documents every variable.

### npm scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` / `build` / `start` / `lint` | Next.js workflows (build runs `prisma generate` first) |
| `npm run db:migrate` | Create/apply migrations during development |
| `npm run db:deploy` | Apply committed migrations (`prisma migrate deploy`, e.g. to Supabase) |
| `npm run db:seed` | Seed demo categories, destinations, packages, users, reviews, coupons, bookings |
| `npm run db:studio` | Prisma Studio |

## Deploying (Vercel + Supabase)

1. **Supabase** → create a project → Project Settings → Database → copy the
   **pooler** connection string (port 6543, `sslmode=require`) into
   `DATABASE_URL` and the **direct** connection string (port 5432) into
   `DIRECT_URL`.
2. Run `npm run db:deploy && npm run db:seed` from your laptop against that
   project (env vars passed in the shell or `.env`).
3. **Storage** → create a *public* bucket named `voyara-uploads`
   (Storage → New bucket → toggle *Public bucket* → Save). Uploads use the
   service-role key (`SUPABASE_SERVICE_ROLE_KEY`), which never ships to the
   browser.
4. **Vercel** → import the Git repo (Root Directory left empty — the repo
   root *is* the Next.js app), Node 22.x, add every variable from
   `.env.example` to Production/Preview, deploy.
5. All pages that query the database are `force-dynamic`, so `next build`
   never needs a live database.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@voyara.travel` | `Admin@123` |
| Customer | `arjun@example.com` | `Travel@123` |
| Customer | `priya@example.com` | `Travel@123` |

The login form offers a one-click demo fill for these accounts.

## Feature map

**Public site** — cinematic home (hero, showcases, stats), explore with
URL-driven search/filters/sort, destinations index + detail (map, attractions,
travel info, sample-labelled reviews), packages index + detail (day-wise
itinerary, live departure dates with seat counts), about, contact, 404.

**Booking flow (server-validated end to end)**
1. `/booking/[slug]?date=&adults=&children=` — traveller details (auth required).
2. `POST /api/bookings` — validates date, seats, min/max travellers, party size;
   computes price (12% tax, child pricing, coupon) **from DB records**, never
   from client input. Returns a `VOY-XXXX-XXXX` reference.
3. `/checkout/[reference]` — owner-only. Simulated payment methods:
   UPI / Card / NetBanking / Cash-on-Arrival with explicit demo scenarios
   (SUCCESS / FAILED / CANCELLED). No credential fields exist.
4. `/confirmation/[reference]` + downloadable PDF receipt.

**User dashboard** — overview (stats, next trip), bookings (status tabs,
cancel / request-cancellation modal, PDF links), payments ledger, wishlist,
my reviews (edit/delete), settings (profile + password change).

**Admin console (`/admin`, role-gated server-side + API-side)** — overview with
KPIs, 30-day booking trend, payment split donut, destination popularity,
recent bookings (charts: Recharts). Full management pages for bookings
(search/filters/detail modal/status updates), destinations and packages
(create/edit/delete with image upload), users (role promotion, delete),
reviews (moderate/delete), coupons (CRUD). Every `/api/admin/*` route calls
`requireAdmin()` — hiding UI is never the only protection.

**APIs** — `{ ok, data }` envelope, Zod validation, per-user rate limits on
auth-adjacent mutations, owner/admin authorization on every private resource.

## Session continuity (why sign-in works everywhere)

Authentication is a **signed JWT** delivered over three interchangeable
channels — whichever the environment allows:

1. `voyara_session` HttpOnly cookie (normal browsers; `SameSite=None;
   Partitioned` over HTTPS so it also works inside cross-site iframe previews);
2. `?t=` on page URLs (the `src/proxy.ts` handler verifies it, injects `x-session-token` for
   the render, then best-effort sets the cookie);
3. `Authorization: Bearer` on client API calls (token kept in `localStorage`
   under `voyara_token`, seeded at sign-in).

This is why sign-in keeps working even where cookies are blocked or stripped.
Logout clears both the cookie and the stored token.

## Simulated payments (important)

- No Stripe/PayPal/Razorpay/UPI/bank integrations exist in this codebase.
- The client never sends amounts, statuses, or payment credentials; the server
  derives the amount from the booking and derives the outcome from the chosen
  *demo scenario*.
- `CASH_ON_ARRIVAL` → booking `CONFIRMED`, payment `PENDING_ON_ARRIVAL`.
- Duplicate-success is guarded transactionally (`updateMany` on `PENDING`).
- Admin revenue tiles are badged **demo** in the UI.

## Sample vs. real data

- Seeded reviews carry `isSample: true` and render a public **Sample** badge.
- Seeded bookings use references `VOY-DEMO-0001/0002`.
- Coupons: `WELCOME10`, `GETAWAY15`, `FLAT2000` valid · `MONSOON25` expired ·
  `FAMILY5` inactive (all flagged as seeded samples).
- Anything created through the UI/API is genuine user data for this install.

## Acceptance tests

With the app running on `:3000` and the DB seeded:

```bash
python3 scripts/acceptance.py
```

69 end-to-end checks: public pages & 404, route protection, listing/detail
APIs, registration/login/roles, server-side booking validation (min travellers,
unknown date, schema limits), owner-only checkout, coupon accept/reject, all
three payment scenarios + duplicate guard, confirmation + PDF, reviews,
wishlist, newsletter/contact, six dashboard pages, admin RBAC (customer
redirect + 403), all six admin pages, admin stats/CRUD, and static proof that
the payments API never reads card data. Exits non-zero on any failure.

## Project layout

```
prisma/            schema, migrations, seed (+ prisma.config.ts at root)
scripts/           acceptance.py (69-check end-to-end suite)
src/app/(site)/    public pages (home, explore, destinations, packages,
                   booking, checkout, confirmation, about, contact, dashboard)
src/app/(auth)/    login, register
src/app/admin/     admin console pages (role-gated layout)
src/app/api/       REST routes (envelope { ok, data })
src/proxy.ts       session token → request header / cookie bridge
src/components/    design system (ui/), motion/, cards/, home/, explore/,
                   booking/, dashboard/, admin/, layout/
src/lib/           db, auth, env, validation, pricing, queries, bookings
public/images/     generated destination/package imagery + leaflet markers
```

## Notes

- `.env` is gitignored (only `.env.example` is committed) and was never
  part of git history.
- The embedded Postgres and its `var/` cluster were removed — the app talks
  to Supabase (or any Postgres) through `DATABASE_URL` only.
- `src/generated/prisma/` is committed so installs/builds need no database;
  `prisma generate` (postinstall) refreshes it.
- Reset a database: `npx prisma migrate reset --force && npm run db:seed`
  (Prisma 7 no longer runs the seed implicitly — always seed after a reset).
- `scripts/acceptance.py` expects a running instance on `:3000` with a
  seeded database.
