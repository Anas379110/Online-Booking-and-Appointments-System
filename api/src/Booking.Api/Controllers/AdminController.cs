using Booking.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/admin")]
[Authorize(Policy = "Admin")]
public class AdminController(BookingDbContext db) : ControllerBase
{
    [HttpGet("overview")]
    public async Task<IActionResult> Overview()
    {
        var today = DateTime.UtcNow.Date;
        var tomorrow = today.AddDays(1);
        return Ok(new
        {
            customers = await db.Users.CountAsync(u => u.Role == Role.CUSTOMER),
            services = await db.Services.CountAsync(s => s.Active),
            staff = await db.Staff.CountAsync(s => s.Active),
            bookingsToday = await db.Bookings.CountAsync(b => b.StartsAt >= today && b.StartsAt < tomorrow && b.Status != BookingStatus.CANCELLED),
            bookingsUpcoming = await db.Bookings.CountAsync(b => b.StartsAt >= today && b.Status != BookingStatus.CANCELLED),
            pendingPayments = await db.Payments.CountAsync(p => p.Status == PaymentStatus.REQUIRES_PAYMENT),
            activeMemberships = await db.CustomerMemberships.CountAsync(m => m.Status == MembershipStatus.ACTIVE),
            failedNotifications = await db.Notifications.CountAsync(n => n.Status == NotificationStatus.FAILED),
        });
    }

    [HttpGet("audit-log")]
    public async Task<IActionResult> AuditLog([FromQuery] int take = 100) =>
        Ok(await db.AuditLogs.AsNoTracking().OrderByDescending(a => a.CreatedAt).Take(Math.Min(take, 500)).ToListAsync());

    [HttpGet("webhook-events")]
    public async Task<IActionResult> WebhookEvents([FromQuery] int take = 50) =>
        Ok(await db.WebhookEvents.AsNoTracking().OrderByDescending(w => w.CreatedAt).Take(Math.Min(take, 200)).ToListAsync());
}
