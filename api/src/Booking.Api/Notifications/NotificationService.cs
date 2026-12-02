using System.Text.Json;
using Booking.Api.Data;

namespace Booking.Api.Notifications;

/// <summary>
/// Notification dispatch behind a provider-agnostic surface, mirroring the
/// payments adapter. The log sender renders the template into the record and
/// the application log; SendGrid (email) and Twilio (SMS) senders implement
/// the same surface once keys are configured.
/// </summary>
public interface INotificationSender
{
    NotificationChannel Channel { get; }
    Task Send(string rendered);
}

public class LogNotificationSender(ILogger<LogNotificationSender> logger) : INotificationSender
{
    public NotificationChannel Channel => NotificationChannel.EMAIL;

    public Task Send(string rendered)
    {
        logger.LogInformation("[notification] {Rendered}", rendered);
        return Task.CompletedTask;
    }
}

public class NotificationService(BookingDbContext db, IEnumerable<INotificationSender> senders)
{
    public async Task<Notification> Send(string customerId, NotificationChannel channel, string template, object payload, string? bookingId = null)
    {
        var rendered = $"{template}: {JsonSerializer.Serialize(payload)}";
        var status = NotificationStatus.SENT;
        string? error = null;
        try
        {
            // Prefer a configured real sender; an unconfigured one throws
            // InvalidOperationException and we fall back to the log sender,
            // so a missing key degrades to logging instead of failing the booking.
            var candidates = senders.Where(s => s.Channel == channel)
                .OrderBy(s => s is LogNotificationSender ? 1 : 0);
            foreach (var sender in candidates)
            {
                try { await sender.Send(rendered); break; }
                catch (InvalidOperationException) when (sender is not LogNotificationSender) { }
            }
        }
        catch (Exception ex)
        {
            status = NotificationStatus.FAILED;
            error = ex.Message;
        }
        var notification = new Notification
        {
            CustomerId = customerId,
            BookingId = bookingId,
            Channel = channel,
            Template = template,
            Payload = JsonSerializer.Serialize(payload),
            Status = status,
            Error = error,
            SentAt = status == NotificationStatus.SENT ? DateTime.UtcNow : null,
        };
        db.Notifications.Add(notification);
        await db.SaveChangesAsync();
        return notification;
    }
}
