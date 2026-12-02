using Booking.Api.Auth;
using Booking.Api.Bookings;
using Booking.Api.Data;
using Booking.Api.Notifications;
using Booking.Api.Payments;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Booking.Tests;

/// <summary>
/// End-to-end booking flow against an in-memory SQLite database. SQLite is a
/// local stand-in only; the production provider is SQL Server (EF Core
/// SqlServer package + InitialCreate migration). Serializable transactions
/// run serialized under SQLite, which preserves the overlap-check semantics
/// these tests assert.
/// </summary>
public class BookingFlowTests : IDisposable
{
    private readonly SqliteConnection connection;
    private readonly BookingDbContext db;
    private readonly BookingService bookings;
    private readonly NotificationService notifications;
    private readonly PaymentService payments;
    private readonly Service service;
    private readonly Staff staff;
    private readonly User customer;

    public BookingFlowTests()
    {
        connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();
        var options = new DbContextOptionsBuilder<BookingDbContext>().UseSqlite(connection).Options;
        db = new BookingDbContext(options);
        db.Database.EnsureCreated();

        var providers = new IPaymentProvider[] { new SimulatedPaymentProvider() };
        var senders = new INotificationSender[] { new LogNotificationSender(NullLogger<LogNotificationSender>.Instance) };
        notifications = new NotificationService(db, senders);
        payments = new PaymentService(db, providers, notifications);
        bookings = new BookingService(db, payments, notifications);

        service = new Service { Slug = "cut", Name = "Haircut", NameAr = "قص", DurationMin = 60, BufferMin = 15, PriceCents = 3000 };
        staff = new Staff { Name = "Rana", NameAr = "رنا", Title = "Stylist", TitleAr = "مصففة" };
        customer = new User { Email = "customer@example.com", PasswordHash = "x", Name = "Nadia" };
        db.Services.Add(service);
        db.Staff.Add(staff);
        db.Users.Add(customer);
        db.SaveChanges();
        // Working Sunday (day 0) 09:00-17:00 UTC.
        db.WorkingHours.Add(new WorkingHours { StaffId = staff.Id, DayOfWeek = 0, StartMin = 9 * 60, EndMin = 17 * 60 });
        db.SaveChanges();
    }

    private static DateTime NextSundayAt(int hour)
    {
        var day = DateTime.UtcNow.Date;
        while (day.DayOfWeek != DayOfWeek.Sunday || day.AddHours(hour) <= DateTime.UtcNow) day = day.AddDays(1);
        return day.AddHours(hour);
    }

    [Fact]
    public async Task CreateThenPayConfirmsTheBooking()
    {
        var start = NextSundayAt(10);
        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        Assert.Equal(BookingStatus.PENDING, booking.Status);

        var payment = await payments.PayBooking(booking.Id, customer.Id, "CUSTOMER");
        Assert.Equal(PaymentStatus.PAID, payment.Status);

        var reloaded = await db.Bookings.AsNoTracking().FirstAsync(b => b.Id == booking.Id);
        Assert.Equal(BookingStatus.CONFIRMED, reloaded.Status);
        Assert.Equal(1, await db.Notifications.CountAsync(n => n.BookingId == booking.Id && n.Template == "booking.confirmed"));
    }

    [Fact]
    public async Task OverlappingBookingIsRejected()
    {
        var start = NextSundayAt(10);
        await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        // Second booking starting inside the first (60min + 15min buffer window).
        await Assert.ThrowsAsync<ConflictException>(() =>
            bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start.AddMinutes(30), null)));
    }

    [Fact]
    public async Task SlotAfterBookingPlusBufferIsBookable()
    {
        var start = NextSundayAt(10);
        await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        var after = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start.AddMinutes(75), null));
        Assert.NotNull(after);
    }

    [Fact]
    public async Task CancelRefundsAPaidBooking()
    {
        var start = NextSundayAt(10);
        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        await payments.PayBooking(booking.Id, customer.Id, "CUSTOMER");
        var cancelled = await bookings.Cancel(booking.Id, customer.Id, "CUSTOMER", "changed plans");
        Assert.Equal(BookingStatus.CANCELLED, cancelled.Status);
        var payment = await db.Payments.FirstAsync(p => p.BookingId == booking.Id);
        Assert.Equal(PaymentStatus.REFUNDED, payment.Status);
    }

    [Fact]
    public async Task PayIsIdempotent()
    {
        var start = NextSundayAt(10);
        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        var first = await payments.PayBooking(booking.Id, customer.Id, "CUSTOMER");
        var second = await payments.PayBooking(booking.Id, customer.Id, "CUSTOMER");
        Assert.Equal(first.ProviderRef, second.ProviderRef);
    }

    [Fact]
    public async Task CustomerCannotCancelSomeoneElsesBooking()
    {
        var other = new User { Email = "other@example.com", PasswordHash = "x", Name = "Other" };
        db.Users.Add(other);
        db.SaveChanges();
        var start = NextSundayAt(10);
        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        await Assert.ThrowsAsync<ForbiddenException>(() => bookings.Cancel(booking.Id, other.Id, "CUSTOMER", null));
    }

    [Fact]
    public async Task SlotListingExcludesTheBookedHour()
    {
        var start = NextSundayAt(10);
        await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, start, null));
        var slots = await bookings.Slots(staff.Id, service.Id, DateOnly.FromDateTime(start));
        // Slot stepping is duration+buffer (75min) from 09:00: 10:15 would
        // overlap the 10:00 booking, 11:30 is the first free start after it.
        Assert.DoesNotContain(slots, s => s.StartsAt == start.AddMinutes(15));
        Assert.Contains(slots, s => s.StartsAt == start.AddMinutes(90));
    }

    public void Dispose()
    {
        db.Dispose();
        connection.Dispose();
    }

    [Fact]
    public async Task StripeCheckoutCreatesSessionReferenceWithoutMarkingPaid()
    {
        var handler = new StubHandler(new HttpResponseMessage(System.Net.HttpStatusCode.OK)
        {
            Content = new StringContent("{\"id\":\"cs_test_1\",\"url\":\"https://checkout.stripe.com/c/pay/cs_test_1\"}"),
        });
        var factory = new StubFactory(handler);
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["STRIPE_SECRET_KEY"] = "sk_test_x" }).Build();
        var stripe = new StripePaymentProvider(factory, config);
        var stripePayments = new PaymentService(db, new IPaymentProvider[] { new SimulatedPaymentProvider(), stripe }, notifications);

        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, NextSundayAt(12), null));
        var result = await stripePayments.CreateBookingCheckout(booking.Id, customer.Id, "CUSTOMER");

        Assert.Equal("cs_test_1", result.SessionId);
        Assert.Equal("https://checkout.stripe.com/c/pay/cs_test_1", result.CheckoutUrl);
        var payment = await db.Payments.AsNoTracking().FirstAsync(p => p.BookingId == booking.Id);
        Assert.Equal(PaymentProvider.STRIPE, payment.Provider);
        Assert.Equal("cs_test_1", payment.ProviderRef);
        Assert.Equal(PaymentStatus.REQUIRES_PAYMENT, payment.Status);
    }

    [Fact]
    public async Task StripeWebhookCompletionMarksPaidAndStoresPaymentIntent()
    {
        var booking = await bookings.Create(customer.Id, new CreateBookingRequest(service.Id, staff.Id, NextSundayAt(14), null));
        var payment = await db.Payments.FirstAsync(p => p.BookingId == booking.Id);
        payment.Provider = PaymentProvider.STRIPE;
        payment.ProviderRef = "cs_test_2";
        await db.SaveChangesAsync();

        var done = await payments.CompleteStripeCheckout("cs_test_2", "pi_2");
        Assert.NotNull(done);
        Assert.Equal(PaymentStatus.PAID, done!.Status);
        Assert.Equal("pi_2", done.ProviderRef);

        var reloaded = await db.Bookings.AsNoTracking().FirstAsync(b => b.Id == booking.Id);
        Assert.Equal(BookingStatus.CONFIRMED, reloaded.Status);

        var again = await payments.CompleteStripeCheckout("cs_test_2", "pi_2");
        Assert.Equal(PaymentStatus.PAID, again!.Status); // idempotent
    }

    private sealed class StubHandler(HttpResponseMessage response) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(response);
    }

    private sealed class StubFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }
}
