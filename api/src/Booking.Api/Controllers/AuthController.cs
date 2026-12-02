using Booking.Api.Auth;
using Booking.Api.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Booking.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController(AuthService auth) : ControllerBase
{
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register(RegisterRequest request) => Ok(await auth.Register(request));

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login(LoginRequest request) => Ok(await auth.Login(request));

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me() => Ok(await auth.Me(CurrentUser.Id(HttpContext)));
}
