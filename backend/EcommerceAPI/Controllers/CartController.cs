using System.Security.Claims;
using EcommerceAPI.DTOs;
using EcommerceAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/cart")]
[Authorize]
public class CartController(ICartService cartService) : ControllerBase
{
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetCart()
    {
        var result = await cartService.GetCartAsync(UserId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpPost("items")]
    public async Task<IActionResult> AddItem(AddToCartRequest request)
    {
        var result = await cartService.AddItemAsync(UserId, request);
        return result == null ? BadRequest(new { message = "Cart not found." }) : Ok(result);
    }

    [HttpPut("items/{itemId}")]
    public async Task<IActionResult> UpdateItem(int itemId, UpdateCartItemRequest request)
    {
        var result = await cartService.UpdateItemAsync(UserId, itemId, request);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpDelete("items/{itemId}")]
    public async Task<IActionResult> RemoveItem(int itemId)
    {
        var result = await cartService.RemoveItemAsync(UserId, itemId);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpDelete]
    public async Task<IActionResult> ClearCart()
    {
        await cartService.ClearCartAsync(UserId);
        return NoContent();
    }
}
