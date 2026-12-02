using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Booking.Api.Data;

public class BookingDbContext(DbContextOptions<BookingDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<Staff> Staff => Set<Staff>();
    public DbSet<WorkingHours> WorkingHours => Set<WorkingHours>();
    public DbSet<TimeOff> TimeOff => Set<TimeOff>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<WebhookEvent> WebhookEvents => Set<WebhookEvent>();
    public DbSet<MembershipPlan> MembershipPlans => Set<MembershipPlan>();
    public DbSet<CustomerMembership> CustomerMemberships => Set<CustomerMembership>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        // Store enums as strings so the database stays readable and matches the documented states.
        var enumConverter = new Func<Type, ValueConverter>(t =>
            (ValueConverter)Activator.CreateInstance(typeof(EnumToStringConverter<>).MakeGenericType(t))!);
        foreach (var entity in model.Model.GetEntityTypes())
        {
            foreach (var property in entity.GetProperties())
            {
                if (property.ClrType.IsEnum)
                    property.SetValueConverter(enumConverter(property.ClrType));
            }
        }

        model.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
        });
        model.Entity<Service>(e =>
        {
            e.HasIndex(s => s.Slug).IsUnique();
        });
        model.Entity<MembershipPlan>(e =>
        {
            e.HasIndex(p => p.Slug).IsUnique();
        });
        model.Entity<WorkingHours>(e =>
        {
            e.HasOne(h => h.Staff).WithMany(s => s.Hours).HasForeignKey(h => h.StaffId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(h => new { h.StaffId, h.DayOfWeek });
        });
        model.Entity<TimeOff>(e =>
        {
            e.HasOne(t => t.Staff).WithMany(s => s.TimeOff).HasForeignKey(t => t.StaffId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(t => new { t.StaffId, t.StartsAt, t.EndsAt });
        });
        model.Entity<Booking>(e =>
        {
            e.HasOne(b => b.Service).WithMany(s => s.Bookings).HasForeignKey(b => b.ServiceId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(b => b.Staff).WithMany(s => s.Bookings).HasForeignKey(b => b.StaffId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(b => b.Customer).WithMany(u => u.Bookings).HasForeignKey(b => b.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(b => new { b.StaffId, b.StartsAt, b.EndsAt });
            e.HasIndex(b => new { b.CustomerId, b.StartsAt });
        });
        model.Entity<Payment>(e =>
        {
            e.HasOne(p => p.Booking).WithOne(b => b.Payment).HasForeignKey<Payment>(p => p.BookingId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(p => p.BookingId).IsUnique();
        });
        model.Entity<WebhookEvent>(e =>
        {
            e.HasIndex(w => w.ExternalId).IsUnique();
        });
        model.Entity<CustomerMembership>(e =>
        {
            e.HasOne(m => m.Customer).WithMany(u => u.Memberships).HasForeignKey(m => m.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(m => m.Plan).WithMany(p => p.Memberships).HasForeignKey(m => m.PlanId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(m => new { m.CustomerId, m.Status });
        });
        model.Entity<Notification>(e =>
        {
            e.HasOne(n => n.Customer).WithMany(u => u.Notifications).HasForeignKey(n => n.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(n => n.Booking).WithMany(b => b.Notifications).HasForeignKey(n => n.BookingId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(n => new { n.CustomerId, n.CreatedAt });
        });
        model.Entity<AuditLog>(e =>
        {
            e.HasIndex(a => new { a.Entity, a.EntityId });
        });
    }
}
