# Deployment (zero cost)

Hosting: Render free plan (Docker web service) for the API.
Database: MS SQL Express 2022 on a free somee.com account (30 MB, no card).
The card's Azure item is intentionally not used: the user chose free Docker
hosting instead of an Azure account (no credit card), same card stack
otherwise.

## Services

| Piece     | Host             | Source                        |
| --------- | ---------------- | ----------------------------- |
| API       | Render (Docker)  | `api/Dockerfile` + `render.yaml` |
| Database  | somee.com MSSQL  | connection string env var     |
| Frontend  | Render (static/Node) | `frontend/` (Next.js 15)   |

## Startup behavior

- `APPLY_MIGRATIONS=true` runs EF Core migrations on boot.
- `SEED_DEMO_DATA=true` reseeds fictional demo data (Rimal Studio) on boot,
  so a wiped free-tier database self-heals. Live data is fictional only.
- somee.com removes databases idle for 30 days; a daily health ping keeps it
  active, and reseeding covers a wipe.

## Environment variables

| Name | Where set | Purpose |
| --- | --- | --- |
| `ConnectionStrings__DefaultConnection` | Render dashboard (secret) | somee.com SQL Server connection string |
| `JWT_SECRET` | Render `generateValue` | JWT signing |
| `APPLY_MIGRATIONS` / `SEED_DEMO_DATA` | blueprint | startup behavior |
| `PAYMENTS_PROVIDER` | blueprint | `STRIPE` (falls back to `SIMULATED` without a key) |
| `STRIPE_SECRET_KEY` | dashboard (secret) | test key, vault entry "Stripe test API keys (booking-platform)" |
| `PAYMENTS_WEBHOOK_SECRET` | dashboard (secret) | Stripe webhook signing secret |
| `SENDGRID_API_KEY` / `SENDGRID_FROM` | dashboard (secret) / blueprint | email notifications |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM` | dashboard (secret) | SMS notifications |
| `NOTIFICATIONS_INBOX` / `TWILIO_TO` | dashboard | demo notification targets |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | dashboard (secret) | seeded admin; never published |
| `FRONTEND_ORIGIN` | blueprint | CORS allow-list |

All senders/providers degrade gracefully: without keys the API runs with
simulated payments and log-only notifications, so health and booking flows
work before any secret is set.
