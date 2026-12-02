using Booking.Api.Auth;
using Booking.Api.Bookings;
using Booking.Api.Common;
using Booking.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/bookings")]
public class BookingsController(BookingDbContext db, BookingService bookings) : ControllerBase
{
    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create(CreateBookingRequest request)
    {
        var booking = await bookings.Create(CurrentUser.Id(HttpContext), request);
        return Created($"/api/v1/bookings/{booking.Id}", booking);
    }

    [HttpGet("mine")]
    [Authorize]
    public async Task<IActionResult> Mine() =>
        Ok(await db.Bookings.AsNoTracking().Include(b => b.Service).Include(b => b.Staff).Include(b => b.Payment)
            .Where(b => b.CustomerId == CurrentUser.Id(HttpContext)).OrderByDescending(b => b.StartsAt).ToListAsync());

    [HttpGet("{id}")]
    [Authorize]
    public async Task<IActionResult> Get(string id)
    {
        var booking = await db.Bookings.AsNoTracking().Include(b => b.Service).Include(b => b.Staff).Include(b => b.Payment)
            .FirstOrDefaultAsync(b => b.Id == id) ?? throw new NotFoundException("booking not found");
        if (booking.CustomerId != CurrentUser.Id(HttpContext) && CurrentUser.Role(HttpContext) != "ADMIN")
            throw new ForbiddenException();
        return Ok(booking);
    }

    public record CancelRequest(string? Reason);

    [HttpPost("{id}/cancel")]
    [Authorize]
    public async Task<IActionResult> Cancel(string id, CancelRequest? request) =>
        Ok(await bookings.Cancel(id, CurrentUser.Id(HttpContext), CurrentUser.Role(HttpContext), request?.Reason));

    public record SetStatusRequest(BookingStatus Status);

    [HttpPost("{id}/status")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> SetStatus(string id, SetStatusRequest request) =>
        Ok(await bookings.SetStatus(id, request.Status, CurrentUser.Id(HttpContext)));

    [HttpGet]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> ListAll([FromQuery] string? status) =>
        Ok(await db.Bookings.AsNoTracking().Include(b => b.Service).Include(b => b.Staff).Include(b => b.Customer).Include(b => b.Payment)
            .Where(b => status == null || b.Status == Enum.Parse<BookingStatus>(status, true))
            .OrderByDescending(b => b.StartsAt).Take(200).ToListAsync());
}
