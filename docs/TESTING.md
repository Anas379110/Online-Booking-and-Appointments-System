# Testing

- `api/tests/Booking.Tests` (xUnit, 16 tests at the pinned revision below):
  - `AvailabilityEngineTests` (7): slot stepping, busy overlap, buffer,
    past-slot hiding, multi-window days.
  - `BookingFlowTests` (9, in-memory SQLite): create/pay/confirm, overlap
    rejection, buffer slot bookable, cancel refunds a paid booking, idempotent
    pay, cross-customer cancel forbidden, slot listing excludes booked hour,
    and two Stripe code paths with no real transaction.
- SQLite is a local stand-in only; production runs SQL Server via the
  InitialCreate EF migration. Serializable transactions run serialized under
  SQLite, preserving the overlap-check semantics under test.
- Verification limit: Dockerfiles are statically checked, not docker-built
  (no Docker daemon in the build sandbox).

## Reproduce an isolated booking check

**Scope:** one service-layer booking from creation through cancellation. No website login, running web server, hosted database, real payment or outbound notification. This does not verify the hosted booking form, delivery of messages, automated reminders, or SQL Server behavior.

You need Git, the .NET 8 SDK, and access to NuGet to restore dependencies. Use a new directory and do not copy any existing `.env` files or service keys into it. Run these POSIX shell commands. The included patch is only for the local test.

```sh
set -eu
git clone https://github.com/Anas379110/Online-Booking-and-Appointments-System rimal-isolated
cd rimal-isolated
git checkout --detach 11bdd6c62fedf274ece514dbfcdf27b2510bf542
sed 's/^PATCH_BLANK_CONTEXT$/ /' <<'RIMAL_TEST_PATCH' | git apply
--- a/api/tests/Booking.Tests/BookingFlowTests.cs
+++ b/api/tests/Booking.Tests/BookingFlowTests.cs
@@ -97,6 +97,28 @@
     }
PATCH_BLANK_CONTEXT
     [Fact]
+    public async Task ReviewerFlowConfirmsAndCancelsOneIsolatedBooking()
+    {
+        var start = NextSundayAt(10);
+        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
+        Assert.Equal(BookingStatus.PENDING, booking.Status);
+
+        var paid = await payments.PayBooking(booking.Id, customer.Id, "CUSTOMER");
+        Assert.Equal(PaymentProvider.SIMULATED, paid.Provider);
+        Assert.Equal(PaymentStatus.PAID, paid.Status);
+        var confirmed = await db.Bookings.AsNoTracking().SingleAsync(b => b.Id == booking.Id);
+        Assert.Equal(BookingStatus.CONFIRMED, confirmed.Status);
+        var confirmation = await db.Notifications.AsNoTracking().SingleAsync(n => n.BookingId == booking.Id && n.Template == "booking.confirmed");
+        Assert.Equal(NotificationStatus.SENT, confirmation.Status); // Log-only sender, no delivery.
+
+        var cancelled = await bookings.Cancel(booking.Id, customer.Id, "CUSTOMER", "Isolated review fixture");
+        Assert.Equal(BookingStatus.CANCELLED, cancelled.Status);
+        var refund = await db.Payments.AsNoTracking().SingleAsync(p => p.BookingId == booking.Id);
+        Assert.Equal(PaymentProvider.SIMULATED, refund.Provider);
+        Assert.Equal(PaymentStatus.REFUNDED, refund.Status);
+    }
+
+    [Fact]
     public async Task CancelRefundsAPaidBooking()
     {
         var start = NextSundayAt(10);
RIMAL_TEST_PATCH
dotnet restore api/tests/Booking.Tests/Booking.Tests.csproj
DOTNET_CLI_USE_MSBUILD_SERVER=0 MSBUILDDISABLENODEREUSE=1 \
  dotnet test api/tests/Booking.Tests/Booking.Tests.csproj \
  --disable-build-servers --no-restore -p:UseSharedCompilation=false \
  --filter 'FullyQualifiedName~ReviewerFlowConfirmsAndCancelsOneIsolatedBooking' \
  --logger 'console;verbosity=normal'
```

Expect `Test Run Successful`, `Total tests: 1`, and `Passed: 1`. The same booking must move from `PENDING` to `CONFIRMED` to `CANCELLED`, and its simulated payment from `PAID` to `REFUNDED`. The test also checks the associated confirmation record. The record's `SENT` value indicates that the log-only sender returned successfully, not that an email or SMS left the test. The fixture constructs the services directly, uses an in-memory SQLite database and synthetic records, and only wires the simulated payment and log-only sender. Nothing needs to be cleaned up in the hosted app.

The patch is a local test aid, not a change in the public repository. Without it, the original suite covers creation, confirmation, and cancellation in separate tests. Do not start the hosted app or replace the test providers with live credentials to reproduce this result.

## Public reviewer path (live site, repeatable)

Verified end-to-end on 2026-12-16 with a synthetic account against the live deployment:

1. Register a new account at `/en/register` (any email; the site is a demonstration, so do not use real personal data).
2. Book any open future slot from the catalog (`/en/book`).
3. At checkout, pay with Stripe's test card `4242 4242 4242 4242`, any future expiry, any CVC and any ZIP. Payments run in Stripe test mode: no real charge is made.
4. After the redirect back, open "My bookings": the booking shows `CONFIRMED` with its Stripe payment recorded. Confirmation arrives through the registered Stripe webhook (`checkout.session.completed`), which is enabled on the live API.
5. Cancel the booking from the same page: it shows `CANCELLED` with the reason and timestamp.

Notes for reviewers: booking notifications go only to the venue's own inbox, never to customer email or SMS. Automated customer reminders are not a current feature.
