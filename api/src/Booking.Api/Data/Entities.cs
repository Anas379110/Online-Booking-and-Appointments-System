namespace Booking.Api.Data;

public enum Role { CUSTOMER, ADMIN }
public enum BookingStatus { PENDING, CONFIRMED, CANCELLED, COMPLETED, NO_SHOW }
public enum PaymentProvider { SIMULATED, STRIPE }
public enum PaymentStatus { REQUIRES_PAYMENT, PAID, REFUNDED, FAILED }
public enum MembershipStatus { ACTIVE, CANCELLED, PAST_DUE }
public enum BillingInterval { MONTH, YEAR }
public enum NotificationChannel { EMAIL, SMS }
public enum NotificationStatus { QUEUED, SENT, FAILED }

public class User
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Phone { get; set; }
    public Role Role { get; set; } = Role.CUSTOMER;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Booking> Bookings { get; set; } = new();
    public List<CustomerMembership> Memberships { get; set; } = new();
    public List<Notification> Notifications { get; set; } = new();
}

public class Service
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string Description { get; set; } = "";
    public string DescriptionAr { get; set; } = "";
    public int DurationMin { get; set; }
    public int PriceCents { get; set; }
    public string Currency { get; set; } = "USD";
    public int BufferMin { get; set; }
    public bool Active { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Booking> Bookings { get; set; } = new();
}

public class Staff
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string Name { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string Title { get; set; } = "";
    public string TitleAr { get; set; } = "";
    public string? Bio { get; set; }
    public string? BioAr { get; set; }
    public bool Active { get; set; } = true;

    public List<WorkingHours> Hours { get; set; } = new();
    public List<TimeOff> TimeOff { get; set; } = new();
    public List<Booking> Bookings { get; set; } = new();
}

public class WorkingHours
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string StaffId { get; set; } = "";
    public Staff Staff { get; set; } = null!;
    public int DayOfWeek { get; set; } // 0 = Sunday .. 6 = Saturday
    public int StartMin { get; set; } // minutes from midnight, local venue time
    public int EndMin { get; set; }
}

public class TimeOff
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string StaffId { get; set; } = "";
    public Staff Staff { get; set; } = null!;
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public string? Reason { get; set; }
}

public class Booking
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string ServiceId { get; set; } = "";
    public Service Service { get; set; } = null!;
    public string StaffId { get; set; } = "";
    public Staff Staff { get; set; } = null!;
    public string CustomerId { get; set; } = "";
    public User Customer { get; set; } = null!;
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.PENDING;
    public int PriceCents { get; set; }
    public string Currency { get; set; } = "USD";
    public string? Notes { get; set; }
    public string? CancelReason { get; set; }
    public DateTime? CancelledAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Payment? Payment { get; set; }
    public List<Notification> Notifications { get; set; } = new();
}

public class Payment
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string BookingId { get; set; } = "";
    public Booking Booking { get; set; } = null!;
    public PaymentProvider Provider { get; set; } = PaymentProvider.SIMULATED;
    public string? ProviderRef { get; set; }
    public int AmountCents { get; set; }
    public string Currency { get; set; } = "USD";
    public PaymentStatus Status { get; set; } = PaymentStatus.REQUIRES_PAYMENT;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class WebhookEvent
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string Provider { get; set; } = "";
    public string EventType { get; set; } = "";
    public string ExternalId { get; set; } = "";
    public string Payload { get; set; } = ""; // JSON
    public DateTime? ProcessedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class MembershipPlan
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string Slug { get; set; } = "";
    public string Name { get; set; } = "";
    public string NameAr { get; set; } = "";
    public int PriceCents { get; set; }
    public string Currency { get; set; } = "USD";
    public BillingInterval Interval { get; set; } = BillingInterval.MONTH;
    public int VisitsPerMonth { get; set; }
    public bool Active { get; set; } = true;

    public List<CustomerMembership> Memberships { get; set; } = new();
}

public class CustomerMembership
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string CustomerId { get; set; } = "";
    public User Customer { get; set; } = null!;
    public string PlanId { get; set; } = "";
    public MembershipPlan Plan { get; set; } = null!;
    public MembershipStatus Status { get; set; } = MembershipStatus.ACTIVE;
    public string? ProviderRef { get; set; }
    public DateTime CurrentPeriodEnd { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Notification
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string CustomerId { get; set; } = "";
    public User Customer { get; set; } = null!;
    public string? BookingId { get; set; }
    public Booking? Booking { get; set; }
    public NotificationChannel Channel { get; set; }
    public string Template { get; set; } = "";
    public string Payload { get; set; } = ""; // JSON
    public NotificationStatus Status { get; set; } = NotificationStatus.QUEUED;
    public string? Error { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SentAt { get; set; }
}

public class AuditLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..25];
    public string? ActorId { get; set; }
    public string Action { get; set; } = "";
    public string Entity { get; set; } = "";
    public string EntityId { get; set; } = "";
    public string? Meta { get; set; } // JSON
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
