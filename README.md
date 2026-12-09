# Online Booking & Appointment Reservation System
**Online Booking & Appointment Reservation System** · Category: Web / App

> Source: `frontend/` (Next.js 15, React + TypeScript, Arabic-first) and `api/` (ASP.NET Core 8 Web API, EF Core + SQL Server). Implementation docs in `docs/`.

## Project overview
Full booking platform with Stripe, SendGrid, and Twilio.

## Highlights
- Calendar availability + conflict prevention
- Stripe Webhooks for refunds and subscriptions
- Email + SMS notification workflows

## Role
Web/Apps Developer: built the web application from frontend through backend services and integrations.

## Technologies used
React, TypeScript, ASP.NET Core, SQL Server, Stripe, SendGrid, Azure, Docker, Twilio

Details in [TECHSTACK.md](./TECHSTACK.md).

## Run with Docker

`docker compose -f api/docker-compose.yml up --build` starts the API stack from `api/`. The image build is tested in CI on every push (see the `docker` workflow).

## Self-hosting

Requirements: Docker (for the API + database stack), or Node.js 20 and the .NET 8 SDK for local development. The project runs at zero cost on free tiers; see [docs/DEPLOY.md](./docs/DEPLOY.md) for the full hosting layout and every environment variable.

### Quick start with Docker

```bash
git clone https://github.com/anas379110/Online-Booking-and-Appointments-System.git
cd Online-Booking-and-Appointments-System
docker compose -f api/docker-compose.yml up --build
```

This starts the ASP.NET Core API with its database. Set `APPLY_MIGRATIONS=true` to create the schema on first boot. Without payment or SMS keys the API runs with simulated providers, so the booking flow works before any secret is configured.

### Frontend (Next.js 15)

```bash
cd frontend
npm install
npm run dev
```

The frontend is an Arabic-first (RTL) / English (LTR) next-intl app. Point it at the API with the environment variables described in [docs/DEPLOY.md](./docs/DEPLOY.md).

### Configuration

All configuration is via environment variables: database connection string, JWT secret, Stripe keys (payments stay simulated until a key is set), Resend for email and Twilio for SMS, and the seeded admin account. The complete table lives in [docs/DEPLOY.md](./docs/DEPLOY.md). Never commit secrets; the repository history is clean of them.

## License

Released under the [MIT License](./LICENSE).
