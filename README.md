# Hexanova

Monorepo: `frontend/` (Vue + Vite) and `backend/` (Node/Express + PostgreSQL via Prisma).

## What changed from the original demo

The original frontend was a client-side-only prototype: passwords lived in
`localStorage`, an admin login was hardcoded in the bundled JS
(`themndems` / `themandss`), Paystack charges were "confirmed" purely by the
browser with no server-side check, and the "Withdraw" button just zeroed the
balance locally and claimed a payout had been sent — nothing was ever
actually paid out. All of that has been replaced:

- Real accounts: bcrypt-hashed passwords, JWT auth, in Postgres.
- Admin account is seeded from environment variables (`npm run seed`), not
  hardcoded in source. Rate-limited login.
- Paystack purchases are verified server-side (`/transaction/verify`) and
  independently confirmed via webhook — the client's own claim of success is
  never trusted, and amounts are checked against the tier price so they can't
  be tampered with.
- Withdrawals go through a real pending → admin-approved → paid pipeline.
  Approving a withdrawal calls Paystack Transfers (mobile money / bank) or
  PayPal Payouts to actually move money. If the payout call fails, the
  user's balance is automatically refunded rather than silently lost.
- Ad rewards are computed and applied server-side, not sent up from the
  client, so they can't be forged.

## Structure

```
frontend/   Vue 3 + Vite SPA
backend/    Express API + Prisma/PostgreSQL
```

## Local setup

**Backend**
```
cd backend
cp .env.example .env      # fill in DATABASE_URL, JWT_SECRET, Paystack/PayPal keys
npm install
npm run prisma:migrate:dev
ADMIN_USERNAME=youradmin ADMIN_PASSWORD=a-long-random-password npm run seed
npm run seed:defaults      # default tiers + settings
npm run dev
```

**Frontend**
```
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:4000
npm install
npm run dev
```

## Deploying to Railway (via GitHub)

This deploys as a **single Railway service**. The root `package.json` builds
the frontend, and the backend serves the built frontend (`frontend/dist`)
as static files alongside its own `/api/*` routes — one process, one port,
one domain, no CORS to configure.

1. Push this repo to GitHub (see `.gitignore` — `.env` files are excluded;
   never commit real secrets).
2. In Railway: **New Project → Deploy from GitHub repo**, pick this repo.
   Leave the service's **Root Directory** unset (i.e. the repo root) — do
   not point it at `backend/` or `frontend/`.
3. Add a **PostgreSQL** plugin to the project — Railway sets `DATABASE_URL`
   on the service automatically when you attach it.
4. On the one service, set the variables listed in `backend/.env.example`:
   real Paystack/PayPal keys, a strong random `JWT_SECRET`, etc.
   `FRONTEND_ORIGIN` can stay unset. Railway will run
   `npm run build` then `npm start` (see root `railway.json`), which builds
   the frontend and runs `prisma migrate deploy` before starting the server.
5. After the first deploy, run the admin seed once against the
   production database — easiest via `railway run` from your machine:
   ```
   railway run npm run seed --prefix backend
   railway run npm run seed:defaults --prefix backend
   ```
   Use a long, random `ADMIN_PASSWORD` — this is the only admin account and
   it controls user data and payouts.
6. In Paystack, point your webhook URL to
   `https://<your-railway-domain>/api/payments/webhook`.

If you'd rather run frontend and backend as two separate Railway services
(e.g. to scale or cache them independently), that still works: set each
service's Root Directory to `frontend/` or `backend/`, add a `railway.json`
back into each folder, set `VITE_API_URL` on the frontend to the backend's
URL, and set `FRONTEND_ORIGIN` on the backend to the frontend's URL for
CORS. The single-service setup above is simpler and is what this repo is
configured for by default.

## Before this takes real payments from real users

- **Payout compliance**: paying users out via mobile money, bank, and PayPal
  is a regulated activity in most places. Confirm your Paystack account has
  Transfers enabled for live mode, and that PayPal Payouts is approved for
  your business account, before flipping on live keys.
- **PayPal FX**: `backend/src/services/payout.service.js` currently passes
  the GHS balance through 1:1 as USD for PayPal payouts — that's a
  placeholder and needs real currency conversion before going live.
- **Bank codes**: the withdrawal form currently asks the user to type a
  Paystack bank code directly; consider swapping in Paystack's `/bank` list
  endpoint for a proper dropdown before launch.
- Keep `REQUIRE_ADMIN_APPROVAL=true` (the default) so no payout ever fires
  without a human reviewing it first.
