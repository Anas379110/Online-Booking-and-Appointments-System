using System.Net;
using System.Text.Json;
using Booking.Api.Auth;

namespace Booking.Api.Common;

public class ExceptionMappingMiddleware(RequestDelegate next, ILogger<ExceptionMappingMiddleware> logger)
{
    public async Task Invoke(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "unhandled api exception");
            var (code, message) = ex switch
            {
                ConflictException c => (HttpStatusCode.Conflict, c.Message),
                NotFoundException n => (HttpStatusCode.NotFound, n.Message),
                UnauthorizedException => (HttpStatusCode.Unauthorized, "unauthorized"),
                InvalidOperationException i => (HttpStatusCode.BadGateway, i.Message),
                ForbiddenException => (HttpStatusCode.Forbidden, "forbidden"),
                _ => (HttpStatusCode.InternalServerError, "internal error"),
            };
            context.Response.StatusCode = (int)code;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new { error = message }));
        }
    }
}

public static class CurrentUser
{
    public static string Id(HttpContext http) =>
        http.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
        ?? http.User.FindFirst("sub")?.Value
        ?? throw new UnauthorizedException();

    public static string Role(HttpContext http) =>
        http.User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value ?? "CUSTOMER";
}
