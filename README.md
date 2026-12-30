# SkyBook

A flight booking engine built as a portfolio project: search, fare families, seat selection, test
payment, manage booking, check-in and cancellation. SkyBook is not a real airline.

## How it works

```mermaid
flowchart LR
  B[Browser: Next.js] -->|search, one line per source| A[NestJS API]
  A --> S1[SkyBook schedule]
  A --> S2[Partner airline, simulated]
  A --> S3[Duffel sandbox, optional]
  A -->|offers, seat holds, bookings| D[(PostgreSQL)]
```

| Folder | What is in it |
| --- | --- |
| `web/` | Next.js 16, React 19, Tailwind 4, deployed to Cloudflare Workers |
| `api/` | NestJS API, deployed to Render |
| `shared/` | Zod schemas, types and fare rules used by both |
| `e2e/` | Playwright journeys with accessibility checks in light and dark |

## Decisions

| Problem | What it does | Trade-off |
| --- | --- | --- |
| A slow or broken supplier | All sources are asked at once, each has a time limit, results are shown as they arrive | The list can grow while you read it |
| Two people picking one seat | `(flight, seat)` is the primary key, so the database decides | Holds expire after 10 minutes |
| Double click or lost connection while paying | The hold id is unique on bookings, so a retry returns the first booking | One booking per hold |
| A price changed by the browser | Prices live in stored offers; the total is checked again when booking | Offers expire after 20 minutes |
| Guessing other people's bookings | Reference and last name, one answer for both mistakes, rate limited, signed short-lived token for changes | No account or history |

Passenger data is deliberately small (names and one email). No passport or card data is collected.

## Payment

With no Stripe key, the payment step is a pretend one where you choose approve or decline. With a
Stripe **test** key, visitors pay on Stripe's own page; live keys are refused at start. The server
sets the amount, books only after Stripe says it is paid (on return or by webhook, whichever comes
first), and refunds a refundable fare when it is cancelled.

## Run it

Needs Node 22 or newer. Without `DATABASE_URL` the API uses an embedded PostgreSQL in `api/.data`.

```bash
npm install
npm run dev          # web on :3000, API on :3001
```

Settings are listed in `api/.env.example` and `web/.env.example`.

## Check it

```bash
npm run typecheck
npm run lint
npm test             # rules and API
npm run test:e2e     # browser journeys, uses installed Chrome
```

## Deploy

- **Database:** a Neon PostgreSQL database. Tables are created on start and are safe to run again.
- **API:** Render, from `render.yaml`. Set `DATABASE_URL`, and the Stripe test keys for card payment. The first
  address in `CORS_ORIGIN` is where Stripe returns visitors.
- **Web:** Cloudflare Workers from `web/`, with `NEXT_PUBLIC_API_URL` set to the API address at
  build time: `npm run cf:build`, then `npm run cf:deploy`.
- **Backups and monitoring:** use Neon's point-in-time restore. `/api/health` is the health check.
  Error monitoring is not set up.

## Not in this demo

Real payments (test mode only), tickets and boarding passes, e-mail,
daylight saving in flight times, multi-city trips, extras such as meals or bags, sign-in, automatic
deletion of old demo bookings, and published API documentation.
