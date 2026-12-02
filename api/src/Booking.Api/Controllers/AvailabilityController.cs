using Booking.Api.Bookings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/availability")]
public class AvailabilityController(BookingService bookings) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Slots([FromQuery] string staffId, [FromQuery] string? serviceId, [FromQuery] string date)
    {
        if (!DateOnly.TryParse(date, out var day))
            return BadRequest(new { error = "date must be YYYY-MM-DD" });
        var slots = await bookings.Slots(staffId, serviceId, day);
        return Ok(slots.Select(s => new { startsAt = s.StartsAt, endsAt = s.EndsAt }));
    }
}
