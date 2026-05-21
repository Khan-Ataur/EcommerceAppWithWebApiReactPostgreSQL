using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Services;

public interface IProductService
{
    Task<ProductListResponse> GetAllAsync(int page, int pageSize, int? categoryId, string? search, bool includeInactive = false);
    Task<ProductDto?> GetByIdAsync(int id);
    Task<IEnumerable<ProductDto>> GetTopSellingAsync(int count);
    Task<ProductDto> CreateAsync(CreateProductRequest request);
    Task<ProductDto?> UpdateAsync(int id, UpdateProductRequest request);
    Task<ProductDto?> ToggleActiveAsync(int id, ToggleActiveRequest request);
    Task<bool> DeleteAsync(int id);
}

public class ProductService(AppDbContext db) : IProductService
{
    public async Task<ProductListResponse> GetAllAsync(int page, int pageSize, int? categoryId, string? search, bool includeInactive = false)
    {
        var query = db.Products
            .Include(p => p.Category)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .AsQueryable();

        if (!includeInactive)
            query = query.Where(p => p.IsActive);

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        // Case-insensitive, multi-token search across name, description, and category.
        // Each whitespace-separated token must match at least one field (AND across tokens, OR across fields).
        // LIKE wildcards (%, _, \) typed by the user are escaped so they match literally.
        string? firstTokenPattern = null;
        if (!string.IsNullOrWhiteSpace(search))
        {
            var tokens = System.Text.RegularExpressions.Regex
                .Split(search.Trim(), @"\s+")
                .Where(t => !string.IsNullOrWhiteSpace(t))
                .Select(EscapeLike)
                .ToArray();

            foreach (var token in tokens)
            {
                var pattern = $"%{token}%";
                query = query.Where(p =>
                    EF.Functions.ILike(p.Name, pattern) ||
                    EF.Functions.ILike(p.Description, pattern) ||
                    EF.Functions.ILike(p.Category.Name, pattern));
            }
            if (tokens.Length > 0) firstTokenPattern = $"%{tokens[0]}%";
        }

        var total = await query.CountAsync();

        // When searching, surface name matches first (more relevant than description matches).
        var orderedQuery = firstTokenPattern != null
            ? query
                .OrderByDescending(p => EF.Functions.ILike(p.Name, firstTokenPattern))
                .ThenByDescending(p => p.CreatedAt)
            : query.OrderByDescending(p => p.CreatedAt);

        var products = await orderedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var items = products.Select(ToDto).ToList();
        return new ProductListResponse(items, total, page, pageSize);
    }

    public async Task<ProductDto?> GetByIdAsync(int id)
    {
        var p = await db.Products
            .Include(p => p.Category)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .FirstOrDefaultAsync(p => p.Id == id);
        return p == null ? null : ToDto(p);
    }

    public async Task<IEnumerable<ProductDto>> GetTopSellingAsync(int count)
    {
        var topIds = await db.OrderItems
            .GroupBy(oi => oi.ProductId)
            .OrderByDescending(g => g.Sum(oi => oi.Quantity))
            .Take(count)
            .Select(g => g.Key)
            .ToListAsync();

        if (!topIds.Any())
        {
            var fallback = await db.Products
                .Include(p => p.Category)
                .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
                .Where(p => p.IsActive)
                .OrderByDescending(p => p.CreatedAt)
                .Take(count)
                .ToListAsync();
            return fallback.Select(ToDto);
        }

        var products = await db.Products
            .Include(p => p.Category)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .Where(p => p.IsActive && topIds.Contains(p.Id))
            .ToListAsync();

        return topIds
            .Select(id => products.FirstOrDefault(p => p.Id == id))
            .Where(p => p != null)
            .Select(p => ToDto(p!));
    }

    public async Task<ProductDto> CreateAsync(CreateProductRequest request)
    {
        var product = new Product
        {
            Name = request.Name,
            Description = request.Description,
            Price = request.Price,
            CostPrice = request.CostPrice,
            Stock = request.Stock,
            ImageUrl = request.ImageUrl,
            CategoryId = request.CategoryId,
            DiscountPercentage = request.DiscountPercentage,
            DiscountEndsAt = request.DiscountEndsAt
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();
        await db.Entry(product).Reference(p => p.Category).LoadAsync();
        return ToDto(product);
    }

    public async Task<ProductDto?> UpdateAsync(int id, UpdateProductRequest request)
    {
        var product = await db.Products
            .Include(p => p.Category)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .FirstOrDefaultAsync(p => p.Id == id);
        if (product == null) return null;

        product.Name = request.Name;
        product.Description = request.Description;
        product.Price = request.Price;
        product.CostPrice = request.CostPrice;
        product.Stock = request.Stock;
        product.ImageUrl = request.ImageUrl;
        product.CategoryId = request.CategoryId;
        product.IsActive = request.IsActive;
        product.DiscountPercentage = request.DiscountPercentage;
        product.DiscountEndsAt = request.DiscountEndsAt;

        await db.SaveChangesAsync();
        await db.Entry(product).Reference(p => p.Category).LoadAsync();
        return ToDto(product);
    }

    public async Task<ProductDto?> ToggleActiveAsync(int id, ToggleActiveRequest request)
    {
        var product = await db.Products
            .Include(p => p.Category)
            .Include(p => p.Images.OrderBy(i => i.DisplayOrder))
            .FirstOrDefaultAsync(p => p.Id == id);
        if (product == null) return null;

        product.IsActive = request.IsActive;
        product.InactiveReason = request.IsActive ? null : request.Reason;

        await db.SaveChangesAsync();
        return ToDto(product);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var product = await db.Products.FindAsync(id);
        if (product == null) return false;
        product.IsActive = false;
        await db.SaveChangesAsync();
        return true;
    }

    private static string EscapeLike(string input) =>
        input.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_");

    private static ProductDto ToDto(Product p) => new(
        p.Id, p.Name, p.Description, p.Price, p.CostPrice, p.Stock,
        p.ImageUrl, p.IsActive, p.InactiveReason,
        p.CategoryId, p.Category?.Name ?? "",
        p.CreatedAt, p.DiscountPercentage, p.DiscountEndsAt,
        (p.Images ?? new List<ProductImage>())
            .OrderBy(i => i.DisplayOrder)
            .Select(i => new ProductImageDto(i.Id, i.Url, i.DisplayOrder))
            .ToList());
}
