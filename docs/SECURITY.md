# Security

- Passwords hashed with BCrypt. JWT (7-day) for sessions; `JWT_SECRET` is
  required outside Development (startup fails closed without it).
- Admin routes behind the `Admin` policy (role claim). Ownership checks on
  booking read/cancel and payment.
- Webhook: HMAC-SHA256 over the raw body, constant-time compare, 503 when no
  secret configured.
- Rate limiting: 120 req/min per IP. CORS allowlist via `FRONTEND_ORIGIN`.
- EF Core parameterized queries throughout; no raw SQL.
- No secrets in the repo: connection string comes from
  `ConnectionStrings__DefaultConnection`; demo seed only via `SEED_DEMO_DATA=true`;
  admin credentials come from `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars.
- Demo content is fictional (Rimal Studio). Demo admin credentials are never published.
