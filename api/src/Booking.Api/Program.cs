using System.Text;
using System.Threading.RateLimiting;
using Booking.Api.Auth;
using Booking.Api.Data;
using Booking.Api.Notifications;
using Booking.Api.Payments;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
        // Entities are returned directly; nav properties form cycles
        // (Staff <-> WorkingHours, Booking <-> Customer). IgnoreCycles
        // serializes the repeated branch as null instead of throwing.
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });
builder.Services.AddDbContext<BookingDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")
        ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is required")));

var jwtSecret = builder.Configuration["JWT_SECRET"];
if (string.IsNullOrEmpty(jwtSecret))
{
    if (!builder.Environment.IsDevelopment())
        throw new InvalidOperationException("JWT_SECRET is required outside Development");
    jwtSecret = "dev-only-insecure-secret-change-me";
}
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret.PadRight(32, '0'))),
        };
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy => policy.RequireRole("ADMIN"));
});

builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
});

var frontendOrigin = builder.Configuration["FRONTEND_ORIGIN"] ?? "http://localhost:3000";
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(frontendOrigin.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
        .AllowAnyHeader().AllowAnyMethod()));

builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<Booking.Api.Bookings.BookingService>();
builder.Services.AddHttpClient();
builder.Services.AddScoped<IPaymentProvider, SimulatedPaymentProvider>();
builder.Services.AddScoped<IPaymentProvider, Booking.Api.Payments.StripePaymentProvider>();
builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<INotificationSender, LogNotificationSender>();
builder.Services.AddScoped<INotificationSender, Booking.Api.Notifications.ResendNotificationSender>();
builder.Services.AddScoped<INotificationSender, Booking.Api.Notifications.TwilioNotificationSender>();
builder.Services.AddScoped<NotificationService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Booking.Api.Data.BookingDbContext>();
    if (app.Environment.IsDevelopment() || Environment.GetEnvironmentVariable("APPLY_MIGRATIONS") == "true")
        db.Database.Migrate();
    if (Environment.GetEnvironmentVariable("SEED_DEMO_DATA") == "true")
        await Booking.Api.Data.DbSeeder.Seed(db, app.Configuration);
}

app.UseMiddleware<Booking.Api.Common.ExceptionMappingMiddleware>();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/api/v1/health", () => Results.Ok(new
{
    status = "ok",
    service = "booking-platform-api",
    startedAt,
    uptimeSeconds = (int)(DateTime.UtcNow - startedAt).TotalSeconds,
})).AllowAnonymous();

app.Run();

public partial class Program
{
    private static readonly DateTime startedAt = DateTime.UtcNow;
}
