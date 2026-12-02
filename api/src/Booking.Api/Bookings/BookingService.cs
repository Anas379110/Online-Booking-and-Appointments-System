using System.Data;
using Booking.Api.Auth;
using Booking.Api.Availability;
using Booking.Api.Data;
using Booking.Api.Notifications;
using Booking.Api.Payments;
using Microsoft.EntityFrameworkCore;
using BookingEntity = global::Booking.Api.Data.Booking;

namespace Booking.Api.Bookings;

public record CreateBookingRequest(string ServiceId, string StaffId, DateTime StartsAt, string? Notes);

public class BookingService(BookingDbContext db, PaymentService payments, NotificationService notifications)
{
    public async Task<IReadOnlyList<Slot>> Slots(string staffId, string? serviceId, DateOnly date)
    {
        var staff = await db.Staff.AsNoTracking().Include(s => s.Hours).FirstOrDefaultAsync(s => s.Id == staffId && s.Active)
            ?? throw new NotFoundException("staff not found");
        var service = serviceId is null ? null
            : await db.Services.AsNoTracking().FirstOrDefaultAsync(s => s.Id == serviceId && s.Active)
                ?? throw new NotFoundException("service not found");
        var dayStart = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var dayEnd = dayStart.AddDays(1);
        var windows = staff.Hours.Where(h => h.DayOfWeek == (int)dayStart.DayOfWeek)
            .Select(h => new Window(h.StartMin, h.EndMin)).ToList();

        var busy = new List<BusyInterval>();
        busy.AddRange(await db.TimeOff.AsNoTracking()
            .Where(t => t.StaffId == staffId && t.StartsAt < dayEnd && t.EndsAt > dayStart)
            .Select(t => new BusyInterval(Ms(t.StartsAt), Ms(t.EndsAt))).ToListAsync());
        busy.AddRange(await db.Bookings.AsNoTracking().Include(b => b.Service)
            .Where(b => b.StaffId == staffId && b.StartsAt < dayEnd && b.EndsAt > dayStart
                && b.Status != BookingStatus.CANCELLED && b.Status != BookingStatus.NO_SHOW)
            .Select(b => new BusyInterval(Ms(b.StartsAt), Ms(b.EndsAt.AddMinutes(b.Service.BufferMin)))).ToListAsync());

        return AvailabilityEngine.ComputeSlots(windows, busy, dayStart,
            service?.DurationMin ?? 60, service?.BufferMin ?? 0, DateTime.UtcNow);
    }

    /// <summary>
    /// Creates a booking inside a SERIALIZABLE transaction so two concurrent
    /// requests for the same slot cannot both commit: the overlap re-check
    /// runs against a serialized read, and the loser retries or fails with a
    /// conflict instead of double-booking.
    /// </summary>
    public async Task<BookingEntity> Create(string customerId, CreateBookingRequest request)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

            var service = await db.Services.FirstOrDefaultAsync(s => s.Id == request.ServiceId && s.Active)
                ?? throw new NotFoundException("service not found");
            var staff = await db.Staff.Include(s => s.Hours).Include(s => s.TimeOff)
                .FirstOrDefaultAsync(s => s.Id == request.StaffId && s.Active)
                ?? throw new NotFoundException("staff not found");

            var startsAt = DateTime.SpecifyKind(request.StartsAt, DateTimeKind.Utc);
            if (startsAt < DateTime.UtcNow) throw new ConflictException("cannot book in the past");
            var endsAt = startsAt.AddMinutes(service.DurationMin);
            var busyEnd = endsAt.AddMinutes(service.BufferMin);

            var dayStart = startsAt.Date;
            var fitsHours = staff.Hours.Any(h => h.DayOfWeek == (int)startsAt.DayOfWeek
                && startsAt >= dayStart.AddMinutes(h.StartMin) && endsAt <= dayStart.AddMinutes(h.EndMin));
            if (!fitsHours) throw new ConflictException("outside staff working hours");
            var inTimeOff = staff.TimeOff.Any(t => startsAt < t.EndsAt && endsAt > t.StartsAt);
            if (inTimeOff) throw new ConflictException("staff is on time off");

            var overlap = await db.Bookings.Include(b => b.Service)
                .Where(b => b.StaffId == staff.Id && b.Status != BookingStatus.CANCELLED && b.Status != BookingStatus.NO_SHOW)
                .AnyAsync(b => startsAt < b.EndsAt.AddMinutes(b.Service.BufferMin) && busyEnd > b.StartsAt);
            if (overlap) throw new ConflictException("slot already booked");

            var booking = new BookingEntity
            {
                ServiceId = service.Id,
                StaffId = staff.Id,
                CustomerId = customerId,
                StartsAt = startsAt,
                EndsAt = endsAt,
                Status = BookingStatus.PENDING,
                PriceCents = service.PriceCents,
                Currency = service.Currency,
                Notes = request.Notes,
            };
            db.Bookings.Add(booking);
            db.Payments.Add(new Payment { BookingId = booking.Id, AmountCents = service.PriceCents, Currency = service.Currency });
            db.AuditLogs.Add(new AuditLog { ActorId = customerId, Action = "booking.create", Entity = "booking", EntityId = booking.Id });
            await db.SaveChangesAsync();
            await tx.CommitAsync();
            return booking;
        });
    }

    public async Task<BookingEntity> Cancel(string bookingId, string userId, string role, string? reason)
    {
        var booking = await db.Bookings.FirstOrDefaultAsync(b => b.Id == bookingId)
            ?? throw new NotFoundException("booking not found");
        if (booking.CustomerId != userId && role != "ADMIN") throw new ForbiddenException();
        if (booking.Status is BookingStatus.CANCELLED or BookingStatus.COMPLETED or BookingStatus.NO_SHOW)
            throw new ConflictException($"cannot cancel from status {booking.Status}");
        booking.Status = BookingStatus.CANCELLED;
        booking.CancelReason = reason;
        booking.CancelledAt = DateTime.UtcNow;
        db.AuditLogs.Add(new AuditLog { ActorId = userId, Action = "booking.cancel", Entity = "booking", EntityId = booking.Id });
        await db.SaveChangesAsync();
        await payments.RefundIfPaid(bookingId, reason ?? "cancelled");
        return booking;
    }

    public async Task<BookingEntity> SetStatus(string bookingId, BookingStatus status, string actorId)
    {
        var booking = await db.Bookings.FindAsync(bookingId) ?? throw new NotFoundException("booking not found");
        booking.Status = status;
        if (status == BookingStatus.CANCELLED) booking.CancelledAt = DateTime.UtcNow;
        db.AuditLogs.Add(new AuditLog { ActorId = actorId, Action = "booking.status", Entity = "booking", EntityId = bookingId, Meta = status.ToString() });
        await db.SaveChangesAsync();
        if (status == BookingStatus.CANCELLED) await payments.RefundIfPaid(bookingId, "cancelled by admin");
        if (status == BookingStatus.COMPLETED)
            await notifications.Send(booking.CustomerId, NotificationChannel.EMAIL, "booking.completed", new { bookingId }, bookingId);
        return booking;
    }

    private static long Ms(DateTime t) => new DateTimeOffset(DateTime.SpecifyKind(t, DateTimeKind.Utc)).ToUnixTimeMilliseconds();
}
