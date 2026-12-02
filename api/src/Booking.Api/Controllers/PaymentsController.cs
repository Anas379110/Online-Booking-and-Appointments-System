using System.Security.Cryptography;
using System.Text;
using System.Linq;
using System.Text.Json;
using Booking.Api.Common;
using Booking.Api.Data;
using Booking.Api.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/payments")]
public class PaymentsController(BookingDbContext db, PaymentService payments, IConfiguration config) : ControllerBase
{
    [HttpPost("bookings/{bookingId}/pay")]
    [Authorize]
    public async Task<IActionResult> Pay(string bookingId)
    {
        var requested = Environment.GetEnvironmentVariable("PAYMENTS_PROVIDER")?.ToUpperInvariant() ?? "SIMULATED";
        if (requested == "STRIPE" && !string.IsNullOrEmpty(config["STRIPE_SECRET_KEY"]))
            return Ok(await payments.CreateBookingCheckout(bookingId, CurrentUser.Id(HttpContext), CurrentUser.Role(HttpContext)));
        return Ok(await payments.PayBooking(bookingId, CurrentUser.Id(HttpContext), CurrentUser.Role(HttpContext)));
    }

    public record RefundRequest(string? Reason);

    [HttpPost("bookings/{bookingId}/refund")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Refund(string bookingId, RefundRequest request) =>
        Ok(await payments.Refund(bookingId, request.Reason ?? "admin refund"));

    /// <summary>
    /// Provider webhook: HMAC-SHA256 over the raw body (Stripe-signature
    /// shape, provider-prefixed), then idempotent processing keyed on the
    /// event's external id so retries and replays are safe. Covers refunds
    /// and subscription lifecycle per the project card.
    /// </summary>
    [HttpPost("webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> Webhook()
    {
        var secret = config["PAYMENTS_WEBHOOK_SECRET"];
        if (string.IsNullOrEmpty(secret))
            return StatusCode(503, new { error = "webhook secret not configured" });

        using var reader = new StreamReader(Request.Body);
        var raw = await reader.ReadToEndAsync();

        // Stripe-Signature: t=<unix>,v1=<hmac-sha256 hex of "{t}.{raw}">
        var header = Request.Headers["Stripe-Signature"].ToString();
        var parts = header.Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(p => p.Split('=', 2)).Where(p => p.Length == 2)
            .ToDictionary(p => p[0].Trim(), p => p[1].Trim());
        if (!parts.TryGetValue("t", out var ts) || !parts.TryGetValue("v1", out var v1))
            return Unauthorized(new { error = "invalid signature" });
        if (!long.TryParse(ts, out var unix) || Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > 300)
            return Unauthorized(new { error = "stale signature" });
        var expected = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{ts}.{raw}"))).ToLowerInvariant();
        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(v1.ToLowerInvariant())))
            return Unauthorized(new { error = "invalid signature" });

        using var doc = JsonDocument.Parse(raw);
        var root = doc.RootElement;
        var externalId = root.GetProperty("id").GetString()!;
        var type = root.GetProperty("type").GetString()!;

        // Idempotency: a duplicate external id is acknowledged without reprocessing.
        if (await db.WebhookEvents.AnyAsync(e => e.ExternalId == externalId))
            return Ok(new { received = true, duplicate = true });

        var evt = new WebhookEvent { Provider = "stripe", EventType = type, ExternalId = externalId, Payload = raw };
        db.WebhookEvents.Add(evt);
        await db.SaveChangesAsync();

        try
        {
            switch (type)
            {
                case "checkout.session.completed":
                    var session = root.GetProperty("data").GetProperty("object");
                    if (session.GetProperty("payment_status").GetString() == "paid")
                        await payments.CompleteStripeCheckout(
                            session.GetProperty("id").GetString()!,
                            session.TryGetProperty("payment_intent", out var pi) ? pi.GetString() : null);
                    break;
                case "charge.refunded":
                    var charge = root.GetProperty("data").GetProperty("object");
                    var intent = charge.TryGetProperty("payment_intent", out var cp) ? cp.GetString() : null;
                    var refunded = await db.Payments.FirstOrDefaultAsync(p => p.ProviderRef == intent);
                    if (refunded is not null) await payments.Refund(refunded.BookingId, "provider refund");
                    break;
                case "customer.subscription.updated":
                case "customer.subscription.deleted":
                    var membershipRef = root.GetProperty("data").GetProperty("object").GetProperty("id").GetString()!;
                    var membership = await db.CustomerMemberships.FirstOrDefaultAsync(m => m.ProviderRef == membershipRef);
                    if (membership is not null)
                    {
                        membership.Status = type == "customer.subscription.deleted" ? MembershipStatus.CANCELLED
                            : root.GetProperty("data").GetProperty("object").GetProperty("status").GetString() == "past_due" ? MembershipStatus.PAST_DUE
                            : MembershipStatus.ACTIVE;
                        await db.SaveChangesAsync();
                    }
                    break;
            }
            evt.ProcessedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();
            return Ok(new { received = true });
        }
        catch (Exception ex)
        {
            // 500 so the provider retries; the WebhookEvent row keeps the payload for replay.
            return StatusCode(500, new { error = ex.Message });
        }
    }
}
