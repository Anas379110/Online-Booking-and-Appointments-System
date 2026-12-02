using Booking.Api.Common;
using Booking.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/notifications")]
public class NotificationsController(BookingDbContext db) : ControllerBase
{
    [HttpGet("mine")]
    [Authorize]
    public async Task<IActionResult> Mine() =>
        Ok(await db.Notifications.AsNoTracking()
            .Where(n => n.CustomerId == CurrentUser.Id(HttpContext))
            .OrderByDescending(n => n.CreatedAt).Take(50).ToListAsync());

    [HttpGet]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> ListAll([FromQuery] string? status) =>
        Ok(await db.Notifications.AsNoTracking().Include(n => n.Customer)
            .Where(n => status == null || n.Status == Enum.Parse<NotificationStatus>(status, true))
            .OrderByDescending(n => n.CreatedAt).Take(200).ToListAsync());
}
