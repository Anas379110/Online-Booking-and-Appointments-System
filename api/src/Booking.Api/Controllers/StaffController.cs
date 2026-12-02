using Booking.Api.Auth;
using Booking.Api.Common;
using Booking.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/staff")]
public class StaffController(BookingDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> List() =>
        Ok(await db.Staff.AsNoTracking().Include(s => s.Hours).Where(s => s.Active).OrderBy(s => s.Name).ToListAsync());

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> Get(string id) =>
        Ok(await db.Staff.AsNoTracking().Include(s => s.Hours).Include(s => s.TimeOff)
            .FirstOrDefaultAsync(s => s.Id == id && s.Active) ?? throw new NotFoundException("staff not found"));

    public record UpsertStaff(string Name, string NameAr, string Title, string TitleAr, string? Bio, string? BioAr, bool Active);
    public record UpsertHours(int DayOfWeek, int StartMin, int EndMin);
    public record AddTimeOffRequest(DateTime StartsAt, DateTime EndsAt, string? Reason);

    [HttpPost]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Create(UpsertStaff request)
    {
        var staff = new Staff
        {
            Name = request.Name, NameAr = request.NameAr, Title = request.Title, TitleAr = request.TitleAr,
            Bio = request.Bio, BioAr = request.BioAr, Active = request.Active,
        };
        db.Staff.Add(staff);
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "staff.create", Entity = "staff", EntityId = staff.Id });
        await db.SaveChangesAsync();
        return Created($"/api/v1/staff/{staff.Id}", staff);
    }

    [HttpPatch("{id}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Update(string id, UpsertStaff request)
    {
        var staff = await db.Staff.FindAsync(id) ?? throw new NotFoundException("staff not found");
        staff.Name = request.Name; staff.NameAr = request.NameAr; staff.Title = request.Title;
        staff.TitleAr = request.TitleAr; staff.Bio = request.Bio; staff.BioAr = request.BioAr; staff.Active = request.Active;
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "staff.update", Entity = "staff", EntityId = id });
        await db.SaveChangesAsync();
        return Ok(staff);
    }

    [HttpPut("{id}/hours")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> SetHours(string id, List<UpsertHours> request)
    {
        var staff = await db.Staff.Include(s => s.Hours).FirstOrDefaultAsync(s => s.Id == id)
            ?? throw new NotFoundException("staff not found");
        db.WorkingHours.RemoveRange(staff.Hours);
        foreach (var h in request)
            db.WorkingHours.Add(new WorkingHours { StaffId = id, DayOfWeek = h.DayOfWeek, StartMin = h.StartMin, EndMin = h.EndMin });
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "staff.hours", Entity = "staff", EntityId = id });
        await db.SaveChangesAsync();
        return Ok(await db.Staff.Include(s => s.Hours).FirstAsync(s => s.Id == id));
    }

    [HttpPost("{id}/time-off")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> AddTimeOff(string id, AddTimeOffRequest request)
    {
        _ = await db.Staff.FindAsync(id) ?? throw new NotFoundException("staff not found");
        var timeOff = new TimeOff
        {
            StaffId = id,
            StartsAt = DateTime.SpecifyKind(request.StartsAt, DateTimeKind.Utc),
            EndsAt = DateTime.SpecifyKind(request.EndsAt, DateTimeKind.Utc),
            Reason = request.Reason,
        };
        db.TimeOff.Add(timeOff);
        db.AuditLogs.Add(new AuditLog { ActorId = CurrentUser.Id(HttpContext), Action = "staff.timeoff", Entity = "staff", EntityId = id });
        await db.SaveChangesAsync();
        return Created($"/api/v1/staff/{id}/time-off/{timeOff.Id}", timeOff);
    }
}
