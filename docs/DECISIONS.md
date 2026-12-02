# Decisions

- 2026-12-02: Card realignment. The portfolio card (Web / App section) sets the
  stack: React, TypeScript, ASP.NET Core, SQL Server, Stripe, SendGrid, Azure,
  Docker, Twilio. The earlier NestJS/Prisma/PostgreSQL backend was replaced by
  an ASP.NET Core + EF Core + SQL Server build. Frontend (Next.js = React +
  TypeScript) kept; its API route contract was preserved so no UI change was
  needed. External providers (Stripe/SendGrid/Twilio) sit behind adapter
  interfaces with local simulated/log implementations until free accounts are
  provisioned, so the full booking flow runs without them.
- Conflict prevention: booking creation runs in a SERIALIZABLE transaction
  with an overlap re-check (slot + service buffer); losers get 409.
- Webhook idempotency: `WebhookEvent.ExternalId` unique; duplicates are
  acknowledged without reprocessing.
