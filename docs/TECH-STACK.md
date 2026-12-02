# Tech Stack (per portfolio card)

| Layer | Card requirement | Implementation |
| --- | --- | --- |
| Frontend | React, TypeScript | Next.js 15 (App Router) + TypeScript, Arabic-first via next-intl |
| Backend | ASP.NET Core | .NET 8 Web API (`api/src/Booking.Api`) |
| Database | SQL Server | EF Core 8 + SqlServer provider, `InitialCreate` migration |
| Payments | Stripe | `IPaymentProvider` adapter; Simulated provider active until Stripe test keys exist; webhook endpoint with HMAC verify + `WebhookEvent.ExternalId` idempotency (refunds + subscriptions) |
| Email | SendGrid | `INotificationSender` adapter; Log sender until SendGrid key exists |
| SMS | Twilio | Same notification adapter surface (SMS channel) |
| Hosting | Azure | Planned (free tier); Docker image builds from `api/Dockerfile` |
| Containers | Docker | `api/Dockerfile` + `api/docker-compose.yml` (api + SQL Server) |
