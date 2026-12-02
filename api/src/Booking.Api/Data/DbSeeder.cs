using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Data;

/// <summary>
/// Seeds the fictional "Rimal Studio" demo venue when SEED_DEMO_DATA=true.
/// All people, prices and contact details are invented sample content; the
/// admin login comes from ADMIN_EMAIL / ADMIN_PASSWORD environment variables
/// and is never hardcoded or published.
/// </summary>
public static class DbSeeder
{
    public static async Task Seed(BookingDbContext db, IConfiguration config)
    {
        if (await db.Services.AnyAsync()) return; // already seeded

        var adminEmail = config["ADMIN_EMAIL"];
        var adminPassword = config["ADMIN_PASSWORD"];
        if (!string.IsNullOrEmpty(adminEmail) && !string.IsNullOrEmpty(adminPassword))
        {
            db.Users.Add(new User
            {
                Email = adminEmail.Trim().ToLowerInvariant(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword),
                Name = "Rimal Studio Admin",
                Role = Role.ADMIN,
            });
        }

        var haircut = new Service { Slug = "signature-haircut", Name = "Signature Haircut", NameAr = "قصة شعر مميزة", Description = "Consultation, cut and styling.", DescriptionAr = "استشارة وقص وتصفيف.", DurationMin = 60, BufferMin = 15, PriceCents = 4500 };
        var facial = new Service { Slug = "glow-facial", Name = "Glow Facial", NameAr = "عناية بالبشرة", Description = "Deep-cleanse facial treatment.", DescriptionAr = "تنظيف عميق للبشرة.", DurationMin = 45, BufferMin = 15, PriceCents = 6000 };
        var manicure = new Service { Slug = "classic-manicure", Name = "Classic Manicure", NameAr = "مانيكير كلاسيكي", Description = "Shape, cuticle care and polish.", DescriptionAr = "تهذيب وعناية وتلميع.", DurationMin = 30, BufferMin = 10, PriceCents = 2500 };
        db.Services.AddRange(haircut, facial, manicure);

        var rana = new Staff { Name = "Rana Haddad", NameAr = "رنا حداد", Title = "Senior Stylist", TitleAr = "مصففة أولى", Bio = "Ten years in editorial styling.", BioAr = "عشر سنوات في تصفيف المجلات." };
        var omar = new Staff { Name = "Omar Saleh", NameAr = "عمر صالح", Title = "Skin Therapist", TitleAr = "أخصائي عناية بالبشرة", Bio = "Certified skin therapist.", BioAr = "أخصائي معتمد بالعناية بالبشرة." };
        db.Staff.AddRange(rana, omar);
        await db.SaveChangesAsync();

        foreach (var (staff, days) in new[] { (rana, new[] { 0, 1, 2, 3, 4 }), (omar, new[] { 0, 1, 3, 4, 6 }) })
            foreach (var day in days)
                db.WorkingHours.Add(new WorkingHours { StaffId = staff.Id, DayOfWeek = day, StartMin = 9 * 60, EndMin = 17 * 60 });

        db.MembershipPlans.AddRange(
            new MembershipPlan { Slug = "rimal-monthly", Name = "Rimal Monthly", NameAr = "اشتراك رمال الشهري", PriceCents = 9900, Interval = BillingInterval.MONTH, VisitsPerMonth = 4 },
            new MembershipPlan { Slug = "rimal-yearly", Name = "Rimal Yearly", NameAr = "اشتراك رمال السنوي", PriceCents = 99900, Interval = BillingInterval.YEAR, VisitsPerMonth = 4 });

        db.AuditLogs.Add(new AuditLog { ActorId = null, Action = "seed.demo", Entity = "system", EntityId = "seed" });
        await db.SaveChangesAsync();
    }
}
