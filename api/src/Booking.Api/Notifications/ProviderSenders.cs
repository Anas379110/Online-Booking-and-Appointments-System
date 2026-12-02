using Booking.Api.Data;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Booking.Api.Notifications;

/// <summary>
/// SendGrid email sender: activates when SENDGRID_API_KEY and
/// SENDGRID_FROM are configured; the NotificationService falls back to the
/// log sender otherwise. Free-tier SendGrid (100 emails/day) is sufficient
/// for the demo venue.
/// </summary>
public class SendGridNotificationSender(IHttpClientFactory http, IConfiguration config) : INotificationSender
{
    public NotificationChannel Channel => NotificationChannel.EMAIL;

    public async Task Send(string rendered)
    {
        var key = config["SENDGRID_API_KEY"] ?? throw new InvalidOperationException("SENDGRID_API_KEY not configured");
        var from = config["SENDGRID_FROM"] ?? throw new InvalidOperationException("SENDGRID_FROM not configured");
        var to = config["NOTIFICATIONS_INBOX"] ?? from; // demo: all mail to the venue inbox, never to fictional customers
        var client = http.CreateClient("sendgrid");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", key);
        var body = JsonSerializer.Serialize(new
        {
            personalizations = new[] { new { to = new[] { new { email = to } } } },
            from = new { email = from },
            subject = "Rimal Studio booking notification",
            content = new[] { new { type = "text/plain", value = rendered } },
        });
        var res = await client.PostAsync("https://api.sendgrid.com/v3/mail/send",
            new StringContent(body, Encoding.UTF8, "application/json"));
        res.EnsureSuccessStatusCode();
    }
}

/// <summary>
/// Twilio SMS sender: activates when TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN
/// and TWILIO_FROM are configured. Trial accounts can only message verified
/// numbers, so the demo recipient is TWILIO_TO (the venue phone).
/// </summary>
public class TwilioNotificationSender(IHttpClientFactory http, IConfiguration config) : INotificationSender
{
    public NotificationChannel Channel => NotificationChannel.SMS;

    public async Task Send(string rendered)
    {
        var sid = config["TWILIO_ACCOUNT_SID"] ?? throw new InvalidOperationException("TWILIO_ACCOUNT_SID not configured");
        var token = config["TWILIO_AUTH_TOKEN"] ?? throw new InvalidOperationException("TWILIO_AUTH_TOKEN not configured");
        var from = config["TWILIO_FROM"] ?? throw new InvalidOperationException("TWILIO_FROM not configured");
        var to = config["TWILIO_TO"] ?? throw new InvalidOperationException("TWILIO_TO not configured");
        var client = http.CreateClient("twilio");
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Basic", Convert.ToBase64String(Encoding.ASCII.GetBytes($"{sid}:{token}")));
        var res = await client.PostAsync($"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["From"] = from, ["To"] = to, ["Body"] = rendered }));
        res.EnsureSuccessStatusCode();
    }
}
