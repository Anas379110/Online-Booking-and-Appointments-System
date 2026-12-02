using Booking.Api.Auth;
using Booking.Api.Common;
using Booking.Api.Data;
using Booking.Api.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/memberships")]
public class MembershipsController(BookingDbContext db, NotificationService notifications) : ControllerBase
{
    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> Plans() =>
        Ok(await db.MembershipPlans.AsNoTracking().Where(p => p.Active).ToListAsync());

    public record UpsertPlan(string Slug, string Name, string NameAr, int PriceCents, string Currency,
        BillingInterval Interval, int VisitsPerMonth, bool Active);

    [HttpPost("plans")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> CreatePlan(UpsertPlan request)
    {
        var plan = new MembershipPlan
        {
            Slug = request.Slug, Name = request.Name, NameAr = request.NameAr, PriceCents = request.PriceCents,
            Currency = request.Currency, Interval = request.Interval, VisitsPerMonth = request.VisitsPerMonth, Active = request.Active,
        };
        db.MembershipPlans.Add(plan);
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "plan.create", Entity = "membership_plan", EntityId = plan.Id });
        await db.SaveChangesAsync();
        return Created($"/api/v1/memberships/plans/{plan.Id}", plan);
    }

    [HttpGet("mine")]
    [Authorize]
    public async Task<IActionResult> Mine() =>
        Ok(await db.CustomerMemberships.AsNoTracking().Include(m => m.Plan)
            .Where(m => m.CustomerId == CurrentUser.Id(HttpContext)).ToListAsync());

    [HttpPost("plans/{planId}/subscribe")]
    [Authorize]
    public async Task<IActionResult> Subscribe(string planId)
    {
        var customerId = CurrentUser.Id(HttpContext);
        var plan = await db.MembershipPlans.FirstOrDefaultAsync(p => p.Id == planId && p.Active)
            ?? throw new NotFoundException("plan not found");
        var existing = await db.CustomerMemberships.FirstOrDefaultAsync(m => m.CustomerId == customerId && m.PlanId == plan.Id && m.Status == MembershipStatus.ACTIVE);
        if (existing is not null) return Ok(existing); // idempotent retry

        // Simulated subscription billing until Stripe keys are configured; the
        // provider ref keeps the shape the webhook reconciler expects.
        var membership = new CustomerMembership
        {
            CustomerId = customerId,
            PlanId = plan.Id,
            Status = MembershipStatus.ACTIVE,
            ProviderRef = $"sim_sub_{Guid.NewGuid():N}"[..25],
            CurrentPeriodEnd = DateTime.UtcNow.Add(plan.Interval == BillingInterval.YEAR ? TimeSpan.FromDays(365) : TimeSpan.FromDays(30)),
        };
        db.CustomerMemberships.Add(membership);
        db.AuditLogs.Add(new AuditLog { ActorId = customerId, Action = "membership.subscribe", Entity = "customer_membership", EntityId = membership.Id });
        await db.SaveChangesAsync();
        await notifications.Send(customerId, NotificationChannel.EMAIL, "membership.subscribed", new { plan = plan.Name, currentPeriodEnd = membership.CurrentPeriodEnd });
        return Created($"/api/v1/memberships/{membership.Id}", membership);
    }

    [HttpPost("{id}/cancel")]
    [Authorize]
    public async Task<IActionResult> Cancel(string id)
    {
        var membership = await db.CustomerMemberships.Include(m => m.Plan).FirstOrDefaultAsync(m => m.Id == id)
            ?? throw new NotFoundException("membership not found");
        var userId = CurrentUser.Id(HttpContext);
        if (membership.CustomerId != userId && CurrentUser.Role(HttpContext) != "ADMIN") throw new ForbiddenException();
        if (membership.Status == MembershipStatus.CANCELLED) return Ok(membership); // idempotent
        membership.Status = MembershipStatus.CANCELLED;
        db.AuditLogs.Add(new AuditLog { ActorId = userId, Action = "membership.cancel", Entity = "customer_membership", EntityId = id });
        await db.SaveChangesAsync();
        await notifications.Send(membership.CustomerId, NotificationChannel.EMAIL, "membership.cancelled", new { plan = membership.Plan.Name });
        return Ok(membership);
    }
}
