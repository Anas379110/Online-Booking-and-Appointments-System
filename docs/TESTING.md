# Testing

- `api/tests/Booking.Tests` (xUnit, 14 tests, all passing):
  - `AvailabilityEngineTests` (7): slot stepping, busy overlap, buffer,
    past-slot hiding, multi-window days.
  - `BookingFlowTests` (7, in-memory SQLite): create/pay/confirm, overlap
    rejection, buffer slot bookable, cancel refunds a paid booking, idempotent
    pay, cross-customer cancel forbidden, slot listing excludes booked hour.
- SQLite is a local stand-in only; production runs SQL Server via the
  InitialCreate EF migration. Serializable transactions run serialized under
  SQLite, preserving the overlap-check semantics under test.
- Verification limit: Dockerfiles are statically checked, not docker-built
  (no Docker daemon in the build sandbox).
