using Booking.Api.Auth;
using Booking.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Payments;

/// <summary>
/// Payments adapter surface. The simulated provider completes charges
/// in-process so the full booking flow works without external accounts;
/// a Stripe provider implements the same surface (charge, refund, webhook)
/// once keys are configured.
/// </summary>
public interface IPaymentProvider
{
    PaymentProvider Kind { get; }
    Task<string> Charge(Payment payment); // returns a provider reference
    Task Refund(Payment payment);
}

public class SimulatedPaymentProvider : IPaymentProvider
{
    public PaymentProvider Kind => PaymentProvider.SIMULATED;

    public Task<string> Charge(Payment payment) => Task.FromResult($"sim_{payment.Id}");

    public Task Refund(Payment payment) => Task.CompletedTask;
}

public record CheckoutResult(string SessionId, string CheckoutUrl);

public class PaymentService(BookingDbContext db, IEnumerable<IPaymentProvider> providers, Notifications.NotificationService notifications)
{
    private IPaymentProvider Active()
    {
        var requested = Environment.GetEnvironmentVariable("PAYMENTS_PROVIDER")?.ToUpperInvariant() ?? "SIMULATED";
        if (requested == "STRIPE" && string.IsNullOrEmpty(Environment.GetEnvironmentVariable("STRIPE_SECRET_KEY")))
            requested = "SIMULATED"; // fall back with a warning logged at startup; never fail a booking on config
        return providers.First(p => p.Kind.ToString() == requested);
    }

    public async Task<Payment> PayBooking(string bookingId, string userId, string userRole)
    {
        var payment = await db.Payments.Include(p => p.Booking).ThenInclude(b => b.Service)
            .FirstOrDefaultAsync(p => p.BookingId == bookingId)
            ?? throw new NotFoundException("payment not found");
        if (payment.Booking.CustomerId != userId && userRole != "ADMIN") throw new ForbiddenException();
        if (payment.Status == PaymentStatus.PAID) return payment; // idempotent retry
        if (payment.Status != PaymentStatus.REQUIRES_PAYMENT)
            throw new ConflictException($"payment cannot be charged from status {payment.Status}");

        var provider = Active();
        var reference = await provider.Charge(payment);
        payment.Status = PaymentStatus.PAID;
        payment.Provider = provider.Kind;
        payment.ProviderRef = reference;
        payment.UpdatedAt = DateTime.UtcNow;
        payment.Booking.Status = BookingStatus.CONFIRMED;
        await db.SaveChangesAsync();
        await notifications.Send(payment.Booking.CustomerId, NotificationChannel.EMAIL, "booking.confirmed",
            new { bookingId = payment.BookingId, service = payment.Booking.Service.Name, startsAt = payment.Booking.StartsAt }, payment.BookingId);
        return payment;
    }

    /// <summary>
    /// Starts a Stripe Checkout Session for a payable booking and records the
    /// session id as the provider reference. Payment completes asynchronously
    /// through the signed webhook (checkout.session.completed).
    /// </summary>
    public async Task<CheckoutResult> CreateBookingCheckout(string bookingId, string userId, string userRole)
    {
        var payment = await db.Payments.Include(p => p.Booking).ThenInclude(b => b.Service)
            .FirstOrDefaultAsync(p => p.BookingId == bookingId)
            ?? throw new NotFoundException("payment not found");
        if (payment.Booking.CustomerId != userId && userRole != "ADMIN") throw new ForbiddenException();
        if (payment.Status != PaymentStatus.REQUIRES_PAYMENT)
            throw new ConflictException($"payment cannot be charged from status {payment.Status}");

        var stripe = providers.OfType<StripePaymentProvider>().FirstOrDefault()
            ?? throw new InvalidOperationException("stripe provider not registered");
        var origin = (Environment.GetEnvironmentVariable("FRONTEND_ORIGIN") ?? "http://localhost:3000").TrimEnd('/');
        var (sessionId, checkoutUrl) = await stripe.CreateCheckoutSession(
            payment, $"{origin}/bookings?paid=1", $"{origin}/book?cancelled=1");
        payment.Provider = PaymentProvider.STRIPE;
        payment.ProviderRef = sessionId;
        payment.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return new CheckoutResult(sessionId, checkoutUrl);
    }

    /// <summary>
    /// Confirms a Checkout Session payment from the signed webhook. Idempotent:
    /// an already-paid payment is returned unchanged. Stores the payment intent
    /// as the provider reference so dashboard refunds resolve.
    /// </summary>
    public async Task<Payment?> CompleteStripeCheckout(string sessionId, string? paymentIntent)
    {
        var payment = await db.Payments.Include(p => p.Booking).ThenInclude(b => b.Service)
            .FirstOrDefaultAsync(p => p.Provider == PaymentProvider.STRIPE &&
                (p.ProviderRef == sessionId || (paymentIntent != null && p.ProviderRef == paymentIntent)));
        if (payment is null || payment.Status == PaymentStatus.PAID) return payment;
        payment.Status = PaymentStatus.PAID;
        if (!string.IsNullOrEmpty(paymentIntent)) payment.ProviderRef = paymentIntent;
        payment.UpdatedAt = DateTime.UtcNow;
        payment.Booking.Status = BookingStatus.CONFIRMED;
        await db.SaveChangesAsync();
        await notifications.Send(payment.Booking.CustomerId, NotificationChannel.EMAIL, "booking.confirmed",
            new { bookingId = payment.BookingId, service = payment.Booking.Service.Name, startsAt = payment.Booking.StartsAt }, payment.BookingId);
        return payment;
    }

    public async Task<Payment?> RefundIfPaid(string bookingId, string reason)
    {
        var payment = await db.Payments.Include(p => p.Booking).FirstOrDefaultAsync(p => p.BookingId == bookingId);
        if (payment is null || payment.Status != PaymentStatus.PAID) return null;
        return await Refund(bookingId, reason);
    }

    public async Task<Payment> Refund(string bookingId, string reason)
    {
        var payment = await db.Payments.Include(p => p.Booking).FirstOrDefaultAsync(p => p.BookingId == bookingId)
            ?? throw new NotFoundException("payment not found");
        if (payment.Status == PaymentStatus.REFUNDED) return payment; // idempotent
        if (payment.Status != PaymentStatus.PAID) throw new ConflictException("only paid payments can be refunded");
        var provider = providers.First(p => p.Kind == payment.Provider);
        await provider.Refund(payment);
        payment.Status = PaymentStatus.REFUNDED;
        payment.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await notifications.Send(payment.Booking.CustomerId, NotificationChannel.EMAIL, "payment.refunded",
            new { bookingId, amountCents = payment.AmountCents, currency = payment.Currency, reason }, bookingId);
        return payment;
    }
}
