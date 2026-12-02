using Booking.Api.Auth;
using Booking.Api.Common;
using Booking.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/services")]
public class ServicesController(BookingDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> List() =>
        Ok(await db.Services.AsNoTracking().Where(s => s.Active).OrderBy(s => s.Name).ToListAsync());

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> Get(string id) =>
        Ok(await db.Services.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id && s.Active)
            ?? throw new NotFoundException("service not found"));

    public record UpsertService(string Slug, string Name, string NameAr, string Description, string DescriptionAr,
        int DurationMin, int PriceCents, string Currency, int BufferMin, bool Active);

    [HttpPost]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Create(UpsertService request)
    {
        var service = new Service
        {
            Slug = request.Slug, Name = request.Name, NameAr = request.NameAr,
            Description = request.Description, DescriptionAr = request.DescriptionAr,
            DurationMin = request.DurationMin, PriceCents = request.PriceCents,
            Currency = request.Currency, BufferMin = request.BufferMin, Active = request.Active,
        };
        db.Services.Add(service);
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "service.create", Entity = "service", EntityId = service.Id });
        await db.SaveChangesAsync();
        return Created($"/api/v1/services/{service.Id}", service);
    }

    [HttpPatch("{id}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Update(string id, UpsertService request)
    {
        var service = await db.Services.FindAsync(id) ?? throw new NotFoundException("service not found");
        service.Slug = request.Slug; service.Name = request.Name; service.NameAr = request.NameAr;
        service.Description = request.Description; service.DescriptionAr = request.DescriptionAr;
        service.DurationMin = request.DurationMin; service.PriceCents = request.PriceCents;
        service.Currency = request.Currency; service.BufferMin = request.BufferMin; service.Active = request.Active;
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "service.update", Entity = "service", EntityId = id });
        await db.SaveChangesAsync();
        return Ok(service);
    }
}
