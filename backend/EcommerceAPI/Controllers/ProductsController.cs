using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using EcommerceAPI.Models;
using EcommerceAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController(
    IProductService productService,
    AppDbContext db,
    IWebHostEnvironment env) : ControllerBase
{
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp", ".gif" };
    private const long MaxFileSize = 5 * 1024 * 1024; // 5MB

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12,
        [FromQuery] int? categoryId = null,
        [FromQuery] string? search = null,
        [FromQuery] bool includeInactive = false)
    {
        pageSize = Math.Min(pageSize, 500);
        // Only admins can see inactive products
        var isAdmin = User.IsInRole("Admin");
        var result = await productService.GetAllAsync(page, pageSize, categoryId, search, includeInactive && isAdmin);
        return Ok(result);
    }

    [HttpGet("top-selling")]
    public async Task<IActionResult> GetTopSelling([FromQuery] int count = 8)
    {
        count = Math.Min(count, 20);
        var result = await productService.GetTopSellingAsync(count);
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await productService.GetByIdAsync(id);
        return result == null ? NotFound() : Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(CreateProductRequest request)
    {
        var result = await productService.CreateAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, UpdateProductRequest request)
    {
        var result = await productService.UpdateAsync(id, request);
        return result == null ? NotFound() : Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}/toggle-active")]
    public async Task<IActionResult> ToggleActive(int id, ToggleActiveRequest request)
    {
        var result = await productService.ToggleActiveAsync(id, request);
        return result == null ? NotFound() : Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await productService.DeleteAsync(id);
        return result ? NoContent() : NotFound();
    }

    // ── Image management ──────────────────────────────────────────────────────

    [Authorize(Roles = "Admin")]
    [HttpPost("{id}/images")]
    [RequestSizeLimit(50 * 1024 * 1024)] // 50MB total
    public async Task<IActionResult> UploadImages(int id, [FromForm] List<IFormFile> files)
    {
        var product = await db.Products.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id);
        if (product == null) return NotFound();
        if (files == null || files.Count == 0) return BadRequest(new { message = "No files provided." });

        var folder = Path.Combine(env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"),
            "uploads", "products", id.ToString());
        Directory.CreateDirectory(folder);

        var nextOrder = product.Images.Any() ? product.Images.Max(i => i.DisplayOrder) + 1 : 0;
        var saved = new List<ProductImage>();

        foreach (var file in files)
        {
            if (file.Length == 0) continue;
            if (file.Length > MaxFileSize)
                return BadRequest(new { message = $"File '{file.FileName}' exceeds 5MB limit." });

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(ext))
                return BadRequest(new { message = $"File type '{ext}' not allowed. Allowed: {string.Join(", ", AllowedExtensions)}" });

            var safeName = $"{Guid.NewGuid():N}{ext}";
            var fullPath = Path.Combine(folder, safeName);

            using (var stream = System.IO.File.Create(fullPath))
                await file.CopyToAsync(stream);

            var url = $"/uploads/products/{id}/{safeName}";
            var image = new ProductImage
            {
                ProductId = id,
                Url = url,
                DisplayOrder = nextOrder++
            };
            db.ProductImages.Add(image);
            saved.Add(image);
        }

        // First image becomes the primary thumbnail if product has none
        if (string.IsNullOrEmpty(product.ImageUrl) && saved.Count > 0)
            product.ImageUrl = saved[0].Url;

        await db.SaveChangesAsync();

        return Ok(saved.Select(i => new ProductImageDto(i.Id, i.Url, i.DisplayOrder)));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}/images/{imageId}")]
    public async Task<IActionResult> DeleteImage(int id, int imageId)
    {
        var image = await db.ProductImages.FirstOrDefaultAsync(i => i.Id == imageId && i.ProductId == id);
        if (image == null) return NotFound();

        var webRoot = env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
        var fullPath = Path.Combine(webRoot, image.Url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
        if (System.IO.File.Exists(fullPath))
        {
            try { System.IO.File.Delete(fullPath); } catch { /* ignore */ }
        }

        db.ProductImages.Remove(image);

        // If this was the primary image, pick a new one (or clear)
        var product = await db.Products.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id);
        if (product != null && product.ImageUrl == image.Url)
        {
            var next = product.Images.Where(i => i.Id != imageId).OrderBy(i => i.DisplayOrder).FirstOrDefault();
            product.ImageUrl = next?.Url ?? string.Empty;
        }

        await db.SaveChangesAsync();
        return NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}/images/{imageId}/primary")]
    public async Task<IActionResult> SetPrimaryImage(int id, int imageId)
    {
        var product = await db.Products.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id);
        if (product == null) return NotFound();

        var image = product.Images.FirstOrDefault(i => i.Id == imageId);
        if (image == null) return NotFound();

        product.ImageUrl = image.Url;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
