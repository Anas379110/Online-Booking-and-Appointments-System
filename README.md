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
