namespace Booking.Api.Availability;

public record Slot(DateTime StartsAt, DateTime EndsAt);
public record Window(int StartMin, int EndMin);
public record BusyInterval(long StartMs, long EndMs);

/// <summary>
/// Slot generation, UTC-based: for a UTC calendar day, take the staff member's
/// working windows for that weekday, subtract time-off and active bookings
/// (each extended by the service buffer), then step through the remaining
/// space in duration+buffer increments. Only future slots are returned.
/// Pure date math, unit-tested without a database.
/// </summary>
public static class AvailabilityEngine
{
    public static IReadOnlyList<Slot> ComputeSlots(
        IReadOnlyList<Window> windows,
        IReadOnlyList<BusyInterval> busy,
        DateTime dayStartUtc,
        int durationMin,
        int bufferMin,
        DateTime nowUtc)
    {
        var dayStartMs = new DateTimeOffset(dayStartUtc, TimeSpan.Zero).ToUnixTimeMilliseconds();
        var nowMs = new DateTimeOffset(nowUtc, TimeSpan.Zero).ToUnixTimeMilliseconds();
        var stepMs = (long)(durationMin + bufferMin) * 60_000;
        var needMs = (long)durationMin * 60_000;
        var slots = new List<Slot>();

        foreach (var w in windows)
        {
            var windowStart = dayStartMs + (long)w.StartMin * 60_000;
            var windowEnd = dayStartMs + (long)w.EndMin * 60_000;
            for (var start = windowStart; start + needMs <= windowEnd; start += stepMs)
            {
                var end = start + needMs;
                var busyEnd = end + (long)bufferMin * 60_000;
                if (start < nowMs) continue;
                var conflict = busy.Any(b => start < b.EndMs && busyEnd > b.StartMs);
                if (!conflict)
                {
                    slots.Add(new Slot(
                        DateTimeOffset.FromUnixTimeMilliseconds(start).UtcDateTime,
                        DateTimeOffset.FromUnixTimeMilliseconds(end).UtcDateTime));
                }
            }
        }
        return slots;
    }
}
