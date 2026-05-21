using EcommerceAPI.DTOs;
using EcommerceAPI.Services;
using Microsoft.AspNetCore.Mvc;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var result = await authService.RegisterAsync(request);
        if (result == null) return Conflict(new { message = "Email already exists." });
        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var (response, isBanned) = await authService.LoginAsync(request);
        if (isBanned) return StatusCode(403, new { message = "Your account has been suspended. Please contact support." });
        if (response == null) return Unauthorized(new { message = "Invalid email or password." });
        return Ok(response);
    }
}
