using System.Security.Claims;
using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/profile")]
[Authorize]
public class ProfileController(AppDbContext db) : ControllerBase
{
    private int CurrentUserId =>
        int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? throw new InvalidOperationException("Missing user id claim."));

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var user = await db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound();
        return Ok(new ProfileDto(user.Id, user.Name, user.Email, user.Phone, user.Address, user.Role, user.CreatedAt));
    }

    [HttpPut]
    public async Task<IActionResult> Update(UpdateProfileRequest request)
    {
        var user = await db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound();

        var nameChanged = user.Name != request.Name;
        var phoneChanged = user.Phone != request.Phone;

        if (phoneChanged)
        {
            db.AddressChangeLogs.Add(new AddressChangeLog
            {
                UserId = user.Id,
                OldPhone = user.Phone,
                NewPhone = request.Phone,
                ChangeType = "PhoneUpdate",
                ChangedByIp = HttpContext.Connection.RemoteIpAddress?.ToString(),
            });
        }

        user.Name = request.Name;
        user.Phone = request.Phone;
        await db.SaveChangesAsync();

        return Ok(new ProfileDto(user.Id, user.Name, user.Email, user.Phone, user.Address, user.Role, user.CreatedAt));
    }

    [HttpPut("address")]
    public async Task<IActionResult> UpdateAddress(UpdateAddressRequest request)
    {
        var user = await db.Users.FindAsync(CurrentUserId);
        if (user == null) return NotFound();

        if (user.Address != request.Address)
        {
            db.AddressChangeLogs.Add(new AddressChangeLog
            {
                UserId = user.Id,
                OldAddress = user.Address,
                NewAddress = request.Address,
                ChangeType = "AddressUpdate",
                ChangedByIp = HttpContext.Connection.RemoteIpAddress?.ToString(),
            });
            user.Address = request.Address;
            await db.SaveChangesAsync();
        }

        return Ok(new ProfileDto(user.Id, user.Name, user.Email, user.Phone, user.Address, user.Role, user.CreatedAt));
    }

    [HttpGet("address-history")]
    public async Task<IActionResult> GetAddressHistory()
    {
        var logs = await db.AddressChangeLogs
            .Where(a => a.UserId == CurrentUserId)
            .OrderByDescending(a => a.ChangedAt)
            .Take(50)
            .Select(a => new AddressLogDto(
                a.Id, a.OldAddress, a.NewAddress, a.OldPhone, a.NewPhone,
                a.ChangeType, a.ChangedByIp, a.ChangedAt))
            .ToListAsync();
        return Ok(logs);
    }
}
