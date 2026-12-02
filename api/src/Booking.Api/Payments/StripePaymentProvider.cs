using Booking.Api.Data;
using System.Net.Http.Headers;
using System.Text.Json;

namespace Booking.Api.Payments;

/// <summary>
/// Stripe test-mode provider over the REST API (no SDK dependency). Interactive
/// charges run as Checkout Sessions: the API creates a session, the frontend
/// redirects the customer to Stripe, and the signed webhook confirms payment.
/// Refunds go through the same key. A misconfigured key never breaks a booking:
/// PaymentService.Active() falls back to the simulated provider when no key is set.
/// </summary>
public class StripePaymentProvider(IHttpClientFactory http, IConfiguration config) : IPaymentProvider
{
    public PaymentProvider Kind => PaymentProvider.STRIPE;

    public Task<string> Charge(Payment payment) =>
        throw new NotSupportedException("Direct Stripe charges require a client payment method; use Checkout Sessions.");

    public async Task<(string SessionId, string CheckoutUrl)> CreateCheckoutSession(Payment payment, string successUrl, string cancelUrl)
    {
        var key = (config["STRIPE_SECRET_KEY"] ?? throw new InvalidOperationException("STRIPE_SECRET_KEY not configured")).Trim();
        var client = http.CreateClient("stripe");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", key);
        var fields = new Dictionary<string, string>
        {
            ["mode"] = "payment",
            ["success_url"] = successUrl,
            ["cancel_url"] = cancelUrl,
            ["line_items[0][quantity]"] = "1",
            ["line_items[0][price_data][currency]"] = payment.Currency.ToLowerInvariant(),
            ["line_items[0][price_data][unit_amount]"] = payment.AmountCents.ToString(),
            ["line_items[0][price_data][product_data][name]"] = payment.Booking?.Service?.Name ?? "Studio booking",
            ["metadata[bookingId]"] = payment.BookingId,
        };
        var res = await client.PostAsync("https://api.stripe.com/v1/checkout/sessions", new FormUrlEncodedContent(fields));
        var body = await res.Content.ReadAsStringAsync();
        if (!res.IsSuccessStatusCode)
            throw new InvalidOperationException($"stripe checkout session failed with status {(int)res.StatusCode}: {body[..Math.Min(body.Length, 300)]}");
        using var doc = JsonDocument.Parse(body);
        return (doc.RootElement.GetProperty("id").GetString()!, doc.RootElement.GetProperty("url").GetString()!);
    }

    public async Task Refund(Payment payment)
    {
        var key = (config["STRIPE_SECRET_KEY"] ?? throw new InvalidOperationException("STRIPE_SECRET_KEY not configured")).Trim();
        if (string.IsNullOrEmpty(payment.ProviderRef))
            throw new InvalidOperationException("payment has no Stripe reference to refund");
        var client = http.CreateClient("stripe");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", key);
        var res = await client.PostAsync("https://api.stripe.com/v1/refunds",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["payment_intent"] = payment.ProviderRef }));
        res.EnsureSuccessStatusCode();
    }
}
