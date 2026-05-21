using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Services;

public interface ICartService
{
    Task<CartDto?> GetCartAsync(int userId);
    Task<CartDto?> AddItemAsync(int userId, AddToCartRequest request);
    Task<CartDto?> UpdateItemAsync(int userId, int cartItemId, UpdateCartItemRequest request);
    Task<CartDto?> RemoveItemAsync(int userId, int cartItemId);
    Task ClearCartAsync(int userId);
}

public class CartService(AppDbContext db) : ICartService
{
    public async Task<CartDto?> GetCartAsync(int userId)
    {
        var cart = await GetCartWithItemsAsync(userId);
        return cart == null ? null : ToDto(cart);
    }

    public async Task<CartDto?> AddItemAsync(int userId, AddToCartRequest request)
    {
        var cart = await GetCartWithItemsAsync(userId);
        if (cart == null) return null;

        var existing = cart.Items.FirstOrDefault(i => i.ProductId == request.ProductId);
        if (existing != null)
        {
            existing.Quantity += request.Quantity;
        }
        else
        {
            cart.Items.Add(new CartItem { CartId = cart.Id, ProductId = request.ProductId, Quantity = request.Quantity });
        }

        await db.SaveChangesAsync();
        cart = await GetCartWithItemsAsync(userId);
        return ToDto(cart!);
    }

    public async Task<CartDto?> UpdateItemAsync(int userId, int cartItemId, UpdateCartItemRequest request)
    {
        var cart = await GetCartWithItemsAsync(userId);
        if (cart == null) return null;

        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId);
        if (item == null) return null;

        if (request.Quantity <= 0)
            db.CartItems.Remove(item);
        else
            item.Quantity = request.Quantity;

        await db.SaveChangesAsync();
        cart = await GetCartWithItemsAsync(userId);
        return ToDto(cart!);
    }

    public async Task<CartDto?> RemoveItemAsync(int userId, int cartItemId)
    {
        var cart = await GetCartWithItemsAsync(userId);
        if (cart == null) return null;

        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId);
        if (item != null)
        {
            db.CartItems.Remove(item);
            await db.SaveChangesAsync();
        }

        cart = await GetCartWithItemsAsync(userId);
        return ToDto(cart!);
    }

    public async Task ClearCartAsync(int userId)
    {
        var cart = await GetCartWithItemsAsync(userId);
        if (cart == null) return;
        db.CartItems.RemoveRange(cart.Items);
        await db.SaveChangesAsync();
    }

    private Task<Cart?> GetCartWithItemsAsync(int userId) =>
        db.Carts
            .Include(c => c.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(c => c.UserId == userId);

    private static CartDto ToDto(Cart cart)
    {
        var items = cart.Items.Select(i => new CartItemDto(
            i.Id, i.ProductId, i.Product.Name, i.Product.ImageUrl,
            i.Product.Price, i.Quantity, i.Product.Price * i.Quantity)).ToList();
        return new CartDto(cart.Id, items, items.Sum(i => i.Subtotal));
    }
}
