using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Services;

public interface IAuthService
{
    Task<AuthResponse?> RegisterAsync(RegisterRequest request);
    Task<(AuthResponse? Response, bool IsBanned)> LoginAsync(LoginRequest request);
}

public class AuthService(AppDbContext db, ITokenService tokenService) : IAuthService
{
    public async Task<AuthResponse?> RegisterAsync(RegisterRequest request)
    {
        if (await db.Users.AnyAsync(u => u.Email == request.Email))
            return null;

        var user = new User
        {
            Name = request.Name,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Phone = request.Phone,
            Address = request.Address,
        };

        db.Users.Add(user);
        await db.SaveChangesAsync();

        // Create empty cart for user
        db.Carts.Add(new Cart { UserId = user.Id });
        await db.SaveChangesAsync();

        return new AuthResponse(tokenService.GenerateToken(user), ToDto(user));
    }

    public async Task<(AuthResponse? Response, bool IsBanned)> LoginAsync(LoginRequest request)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return (null, false);
        if (user.IsBanned)
            return (null, true);
        return (new AuthResponse(tokenService.GenerateToken(user), ToDto(user)), false);
    }

    private static UserDto ToDto(User u) => new(u.Id, u.Name, u.Email, u.Role);
}
