using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/admin/customers")]
[Authorize(Roles = "Admin")]
public class CustomersController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var customers = await db.Users
            .Where(u => u.Role == "Customer")
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new
            {
                u.Id, u.Name, u.Email, u.CreatedAt, u.IsBanned,
                OrderCount = u.Orders.Count,
                TotalSpent = (decimal?)u.Orders.Sum(o => (decimal?)o.TotalAmount) ?? 0m
            })
            .ToListAsync();

        var result = customers.Select(u =>
            new CustomerDto(u.Id, u.Name, u.Email, u.CreatedAt, u.OrderCount, u.TotalSpent, u.IsBanned));

        return Ok(result);
    }

    [HttpPut("{id}/ban")]
    public async Task<IActionResult> Ban(int id)
    {
        var user = await db.Users.FindAsync(id);
        if (user == null) return NotFound();
        user.IsBanned = true;
        await db.SaveChangesAsync();
        return Ok(new { message = $"{user.Name} has been banned." });
    }

    [HttpPut("{id}/unban")]
    public async Task<IActionResult> Unban(int id)
    {
        var user = await db.Users.FindAsync(id);
        if (user == null) return NotFound();
        user.IsBanned = false;
        await db.SaveChangesAsync();
        return Ok(new { message = $"{user.Name} has been unbanned." });
    }
}
