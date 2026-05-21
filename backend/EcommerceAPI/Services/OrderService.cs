using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using EcommerceAPI.Services.Payments;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Services;

public interface IOrderService
{
    Task<OrderDto?> PlaceOrderAsync(int userId, PlaceOrderRequest request);
    Task<IEnumerable<OrderDto>> GetUserOrdersAsync(int userId);
    Task<OrderDto?> GetOrderByIdAsync(int orderId, int userId, bool isAdmin);
    Task<IEnumerable<OrderDto>> GetAllOrdersAsync();
    Task<OrderDto?> UpdateStatusAsync(int orderId, UpdateOrderStatusRequest request);
}

public class OrderService(
    AppDbContext db,
    ICartService cartService,
    IPaymentGatewayResolver gatewayResolver) : IOrderService
{
    public async Task<OrderDto?> PlaceOrderAsync(int userId, PlaceOrderRequest request)
    {
        var cart = await db.Carts
            .Include(c => c.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart == null || !cart.Items.Any()) return null;

        var totalAmount = cart.Items.Sum(i => i.Product.Price * i.Quantity);

        var order = new Order
        {
            UserId = userId,
            ShippingAddress = request.ShippingAddress,
            TotalAmount = totalAmount
        };

        foreach (var item in cart.Items)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = item.Product.Price,
                UnitCost = item.Product.CostPrice  // snapshot — cost may change later
            });
            item.Product.Stock -= item.Quantity;
        }

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        // ── Payment ────────────────────────────────────────────────────────
        var gateway = gatewayResolver.Resolve(request.PaymentMethod);
        var details = request.PaymentDetails ?? new Dictionary<string, string>();
        var result = await gateway.ProcessAsync(new PaymentRequest(order.Id, totalAmount, details));

        var payment = new Payment
        {
            OrderId = order.Id,
            Method = request.PaymentMethod,
            Status = result.Status,
            Amount = totalAmount,
            TransactionId = result.TransactionId,
            PayerReference = result.PayerReference,
            GatewayResponse = result.GatewayResponse,
            CompletedAt = result.Status == "Completed" ? DateTime.UtcNow : (DateTime?)null,
        };
        db.Payments.Add(payment);

        // For prepaid methods that fail, mark order Cancelled and restock
        if (!result.Success && request.PaymentMethod != "COD")
        {
            order.Status = "Cancelled";
            foreach (var item in order.Items)
            {
                var product = await db.Products.FindAsync(item.ProductId);
                if (product != null) product.Stock += item.Quantity;
            }
        }

        await db.SaveChangesAsync();

        // Only clear the cart on a successful flow
        if (result.Success || request.PaymentMethod == "COD")
            await cartService.ClearCartAsync(userId);

        return await GetOrderDtoAsync(order.Id);
    }

    public async Task<IEnumerable<OrderDto>> GetUserOrdersAsync(int userId)
    {
        var orders = await db.Orders
            .Include(o => o.User)
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .Include(o => o.Payment)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();
        return orders.Select(ToDto);
    }

    public async Task<OrderDto?> GetOrderByIdAsync(int orderId, int userId, bool isAdmin)
    {
        var order = await db.Orders
            .Include(o => o.User)
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && (isAdmin || o.UserId == userId));
        return order == null ? null : ToDto(order);
    }

    public async Task<IEnumerable<OrderDto>> GetAllOrdersAsync()
    {
        var orders = await db.Orders
            .Include(o => o.User)
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .Include(o => o.Payment)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();
        return orders.Select(ToDto);
    }

    public async Task<OrderDto?> UpdateStatusAsync(int orderId, UpdateOrderStatusRequest request)
    {
        var order = await db.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);
        if (order == null) return null;

        order.Status = request.Status;

        // For COD orders, complete payment when delivered
        if (request.Status == "Delivered" && order.Payment != null
            && order.Payment.Method == "COD" && order.Payment.Status != "Completed")
        {
            order.Payment.Status = "Completed";
            order.Payment.CompletedAt = DateTime.UtcNow;
        }

        await db.SaveChangesAsync();
        return await GetOrderDtoAsync(orderId);
    }

    private async Task<OrderDto?> GetOrderDtoAsync(int orderId)
    {
        var order = await db.Orders
            .Include(o => o.User)
            .Include(o => o.Items).ThenInclude(i => i.Product)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);
        return order == null ? null : ToDto(order);
    }

    private static OrderDto ToDto(Order o) => new(
        o.Id, o.Status, o.TotalAmount, o.ShippingAddress, o.CreatedAt,
        o.User?.Name ?? "—",
        o.User?.Email ?? "—",
        o.User?.Phone,
        o.Items.Select(i => new OrderItemDto(
            i.ProductId, i.Product?.Name ?? "", i.Quantity, i.UnitPrice, i.UnitPrice * i.Quantity)),
        o.Payment == null ? null : new PaymentDto(
            o.Payment.Id, o.Payment.Method, o.Payment.Status, o.Payment.Amount,
            o.Payment.TransactionId, o.Payment.PayerReference,
            o.Payment.CreatedAt, o.Payment.CompletedAt));
}
