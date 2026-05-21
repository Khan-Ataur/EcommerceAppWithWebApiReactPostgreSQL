using System.Security.Claims;
using EcommerceAPI.Data;
using EcommerceAPI.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/favourites")]
[Authorize]
public class FavouritesController(AppDbContext db) : ControllerBase
{
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var ids = await db.Favourites
            .Where(f => f.UserId == UserId)
            .Select(f => f.ProductId)
            .ToListAsync();
        return Ok(ids);
    }

    [HttpPost("{productId}")]
    public async Task<IActionResult> Add(int productId)
    {
        if (await db.Favourites.AnyAsync(f => f.UserId == UserId && f.ProductId == productId))
            return Ok();
        db.Favourites.Add(new Favourite { UserId = UserId, ProductId = productId });
        await db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("{productId}")]
    public async Task<IActionResult> Remove(int productId)
    {
        var fav = await db.Favourites
            .FirstOrDefaultAsync(f => f.UserId == UserId && f.ProductId == productId);
        if (fav == null) return NotFound();
        db.Favourites.Remove(fav);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
