namespace EcommerceAPI.DTOs;

// ── Auth ──────────────────────────────────────────────────────────────────────

public record RegisterRequest(string Name, string Email, string Password, string? Phone, string? Address);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string AccessToken, UserDto User);
public record UserDto(int Id, string Name, string Email, string Role);
public record CustomerDto(int Id, string Name, string Email, DateTime CreatedAt, int OrderCount, decimal TotalSpent, bool IsBanned);

// ── Profile ──────────────────────────────────────────────────────────────────

public record ProfileDto(int Id, string Name, string Email, string? Phone, string? Address, string Role, DateTime CreatedAt);
public record UpdateProfileRequest(string Name, string? Phone);
public record UpdateAddressRequest(string Address);
public record AddressLogDto(int Id, string? OldAddress, string? NewAddress, string? OldPhone, string? NewPhone, string ChangeType, string? ChangedByIp, DateTime ChangedAt);

// ── Category ─────────────────────────────────────────────────────────────────

public record CategoryDto(int Id, string Name, string Description);
public record CreateCategoryRequest(string Name, string Description);

// ── Product ───────────────────────────────────────────────────────────────────

public record ProductImageDto(int Id, string Url, int DisplayOrder);

public record ProductDto(
    int Id, string Name, string Description,
    decimal Price, decimal? CostPrice, int Stock, string ImageUrl,
    bool IsActive, string? InactiveReason,
    int CategoryId, string CategoryName,
    DateTime CreatedAt, decimal? DiscountPercentage, DateTime? DiscountEndsAt,
    IEnumerable<ProductImageDto> Images);

public record CreateProductRequest(
    string Name, string Description,
    decimal Price, decimal? CostPrice, int Stock, string ImageUrl, int CategoryId,
    decimal? DiscountPercentage, DateTime? DiscountEndsAt);

public record UpdateProductRequest(
    string Name, string Description,
    decimal Price, decimal? CostPrice, int Stock, string ImageUrl,
    int CategoryId, bool IsActive,
    decimal? DiscountPercentage, DateTime? DiscountEndsAt);

public record ToggleActiveRequest(bool IsActive, string? Reason);

public record ProductListResponse(IEnumerable<ProductDto> Items, int TotalCount, int Page, int PageSize);

// ── Cart ──────────────────────────────────────────────────────────────────────

public record CartDto(int Id, IEnumerable<CartItemDto> Items, decimal TotalAmount);

public record CartItemDto(
    int Id, int ProductId, string ProductName,
    string ImageUrl, decimal UnitPrice, int Quantity, decimal Subtotal);

public record AddToCartRequest(int ProductId, int Quantity);
public record UpdateCartItemRequest(int Quantity);

// ── Order ─────────────────────────────────────────────────────────────────────

public record OrderDto(
    int Id, string Status, decimal TotalAmount,
    string ShippingAddress, DateTime CreatedAt,
    string CustomerName, string CustomerEmail, string? CustomerPhone,
    IEnumerable<OrderItemDto> Items,
    PaymentDto? Payment);

public record OrderItemDto(
    int ProductId, string ProductName,
    int Quantity, decimal UnitPrice, decimal Subtotal);

public record PlaceOrderRequest(
    string ShippingAddress,
    string PaymentMethod,
    Dictionary<string, string>? PaymentDetails);
public record UpdateOrderStatusRequest(string Status);

// ── Payment ──────────────────────────────────────────────────────────────────

public record PaymentMethodDto(string Method, string DisplayName);
public record PaymentDto(
    int Id, string Method, string Status, decimal Amount,
    string? TransactionId, string? PayerReference,
    DateTime CreatedAt, DateTime? CompletedAt);

// ── Reports ──────────────────────────────────────────────────────────────────

public record ProfitLossBucketDto(
    string Period,           // "2026-04-30" for daily, "2026-04" for monthly
    decimal Revenue,
    decimal Cost,
    decimal Profit,
    decimal Margin,          // %
    int OrderCount,
    int ItemsSold,
    int ItemsWithCost);

public record ProfitLossSummaryDto(
    DateTime From,
    DateTime To,
    string GroupBy,
    decimal TotalRevenue,
    decimal TotalCost,
    decimal TotalProfit,
    decimal AverageMargin,
    int TotalOrders,
    int TotalItemsSold,
    int ItemsMissingCost,
    IEnumerable<ProfitLossBucketDto> Buckets);
