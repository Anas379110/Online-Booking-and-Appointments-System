using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Booking.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace Booking.Api.Auth;

public record RegisterRequest(string Email, string Password, string Name);
public record LoginRequest(string Email, string Password);
public record PublicUser(string Id, string Email, string Name, string Role);
public record AuthResponse(string Token, PublicUser User);

public class AuthService(BookingDbContext db, IConfiguration config)
{
    public async Task<AuthResponse> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
            throw new ConflictException("email already registered");
        var user = new User
        {
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Name = request.Name.Trim(),
            Role = Role.CUSTOMER,
        };
        db.Users.Add(user);
        db.AuditLogs.Add(new AuditLog { ActorId = user.Id, Action = "auth.register", Entity = "user", EntityId = user.Id });
        await db.SaveChangesAsync();
        return new AuthResponse(Sign(user), ToPublic(user));
    }

    public async Task<AuthResponse> Login(LoginRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == request.Email.Trim().ToLowerInvariant())
            ?? throw new UnauthorizedException();
        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            throw new UnauthorizedException();
        return new AuthResponse(Sign(user), ToPublic(user));
    }

    public async Task<PublicUser> Me(string userId)
    {
        var user = await db.Users.FindAsync(userId) ?? throw new UnauthorizedException();
        return ToPublic(user);
    }

    private string Sign(User user)
    {
        var secret = config["JWT_SECRET"] ?? "dev-only-insecure-secret-change-me";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret.PadRight(32, '0')));
        var token = new JwtSecurityToken(
            claims: new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Role, user.Role.ToString()),
            },
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static PublicUser ToPublic(User user) => new(user.Id, user.Email, user.Name, user.Role.ToString());
}

public class ConflictException(string message) : Exception(message);
public class UnauthorizedException() : Exception("unauthorized");
public class NotFoundException(string message) : Exception(message);
public class ForbiddenException() : Exception("forbidden");
