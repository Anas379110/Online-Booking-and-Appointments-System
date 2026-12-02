using Booking.Api.Availability;
using Xunit;

namespace Booking.Tests;

public class AvailabilityEngineTests
{
    private static readonly DateTime Day = new(2030, 6, 3, 0, 0, 0, DateTimeKind.Utc); // a Monday
    private const long Min = 60_000L;

    private static long Ms(DateTime t) => new DateTimeOffset(t, TimeSpan.Zero).ToUnixTimeMilliseconds();

    private static IReadOnlyList<Slot> Run(
        IReadOnlyList<Window>? windows = null,
        IReadOnlyList<BusyInterval>? busy = null,
        int durationMin = 60,
        int bufferMin = 0,
        DateTime? now = null) =>
        AvailabilityEngine.ComputeSlots(
            windows ?? new[] { new Window(9 * 60, 12 * 60) },
            busy ?? Array.Empty<BusyInterval>(),
            Day, durationMin, bufferMin, now ?? Day.AddMinutes(-60));

    [Fact]
    public void GeneratesHourlySlotsInsideASingleWindow()
    {
        var slots = Run();
        Assert.Equal(
            new[] { Day.AddHours(9), Day.AddHours(10), Day.AddHours(11) },
            slots.Select(s => s.StartsAt).ToArray());
    }

    [Fact]
    public void DropsSlotsThatOverlapABusyInterval()
    {
        var slots = Run(busy: new[] { new BusyInterval(Ms(Day.AddHours(10)), Ms(Day.AddHours(11))) });
        Assert.Equal(new[] { Day.AddHours(9), Day.AddHours(11) }, slots.Select(s => s.StartsAt).ToArray());
    }

    [Fact]
    public void StepsStartsByDurationPlusBuffer()
    {
        // 11:30 + 60min ends at 12:30, past the 12:00 window close, so only two starts fit.
        var slots = Run(bufferMin: 15);
        Assert.Equal(
            new[] { Day.AddHours(9), Day.AddHours(10).AddMinutes(15) },
            slots.Select(s => s.StartsAt).ToArray());
    }

    [Fact]
    public void FreesTheSlotRightAfterABookingPlusItsBuffer()
    {
        // Booking 09:00-10:30 already includes the 30-minute buffer, so 10:30 is free.
        var slots = Run(
            windows: new[] { new Window(9 * 60, 13 * 60) },
            busy: new[] { new BusyInterval(Ms(Day.AddHours(9)), Ms(Day.AddHours(10).AddMinutes(30))) },
            bufferMin: 30);
        Assert.Equal(
            new[] { Day.AddHours(10).AddMinutes(30), Day.AddHours(12) },
            slots.Select(s => s.StartsAt).ToArray());
    }

    [Fact]
    public void HidesPastSlots()
    {
        var slots = Run(now: Day.AddHours(10));
        Assert.Equal(new[] { Day.AddHours(10), Day.AddHours(11) }, slots.Select(s => s.StartsAt).ToArray());
    }

    [Fact]
    public void SplitsAvailabilityAroundMultipleWindows()
    {
        var slots = Run(
            windows: new[] { new Window(9 * 60, 10 * 60), new Window(14 * 60, 15 * 60) },
            durationMin: 30);
        Assert.Equal(4, slots.Count);
    }
}
