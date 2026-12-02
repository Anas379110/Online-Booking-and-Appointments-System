using Booking.Api.Data;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Booking.Api.Payments;

/// <summary>
/// Stripe test-mode provider over the REST API (no SDK dependency). Refunds
/// go through once STRIPE_SECRET_KEY is configured; interactive charges in
/// test mode stay on the simulated path unless a Stripe Checkout flow is
/// wired in the frontend, so a misconfigured key can never break a booking.
/// The webhook controller already verifies signatures and processes
/// charge.refunded / subscription events idempotently.
/// </summary>
public class StripePaymentProvider(IHttpClientFactory http, IConfiguration config) : IPaymentProvider
{
    public PaymentProvider Kind => PaymentProvider.STRIPE;

    public Task<string> Charge(Payment payment) =>
        throw new NotSupportedException("Direct Stripe charges require a client payment method; use the simulated provider or add Stripe Checkout.");

    public async Task Refund(Payment payment)
    {
        var key = config["STRIPE_SECRET_KEY"] ?? throw new InvalidOperationException("STRIPE_SECRET_KEY not configured");
        if (string.IsNullOrEmpty(payment.ProviderRef))
            throw new InvalidOperationException("payment has no Stripe reference to refund");
        var client = http.CreateClient("stripe");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", key);
        var res = await client.PostAsync("https://api.stripe.com/v1/refunds",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["payment_intent"] = payment.ProviderRef }));
        res.EnsureSuccessStatusCode();
    }
}
