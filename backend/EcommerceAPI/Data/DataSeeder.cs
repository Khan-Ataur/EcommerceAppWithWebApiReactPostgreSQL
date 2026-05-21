using EcommerceAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Data;

public static class DataSeeder
{
    public static async Task SeedAdminAsync(AppDbContext db)
    {
        const string adminEmail = "admin@shopeasy.com";
        if (await db.Users.AnyAsync(u => u.Email == adminEmail)) return;

        var admin = new User
        {
            Name = "Admin",
            Email = adminEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@2026"),
            Role = "Admin",
            CreatedAt = DateTime.UtcNow
        };
        db.Users.Add(admin);
        await db.SaveChangesAsync();

        db.Carts.Add(new Cart { UserId = admin.Id });
        await db.SaveChangesAsync();
    }

    public static async Task SeedProductsAsync(AppDbContext db)
    {
        if (await db.Products.CountAsync() >= 18) return;

        var products = new List<Product>
        {
            // ── Electronics ───────────────────────────────────────────────────
            new() {
                Name = "MacBook Pro 14\"",
                Description = "Apple M3 Pro chip with 11-core CPU and 14-core GPU. Stunning Liquid Retina XDR display, up to 18 hours battery life, MagSafe charging, and ProRes video. The ultimate laptop for professional creators.",
                Price = 1299.99m, Stock = 15, CategoryId = 1,
                ImageUrl = "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80"
            },
            new() {
                Name = "iPhone 15 Pro",
                Description = "Titanium design meets the A17 Pro chip — the first 3nm chip in a smartphone. Features 48MP main camera, 5x Telephoto zoom, USB 3 speed, and Action button. Available in Natural Titanium.",
                Price = 999.99m, Stock = 30, CategoryId = 1,
                ImageUrl = "https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=600&q=80"
            },
            new() {
                Name = "Sony WH-1000XM5 Headphones",
                Description = "Industry-leading noise canceling with Auto NC Optimizer. 30-hour battery life, quick charging (3 min charge = 3 hrs playback), multipoint connection, and crystal clear hands-free calling.",
                Price = 349.99m, Stock = 25, CategoryId = 1,
                ImageUrl = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80"
            },
            new() {
                Name = "Samsung Galaxy Watch 6",
                Description = "Advanced health monitoring with body composition analysis, sleep coaching, and heart rate tracking. Sapphire Crystal display, 40-hour battery, GPS, and 5ATM water resistance.",
                Price = 299.99m, Stock = 20, CategoryId = 1,
                ImageUrl = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80"
            },
            new() {
                Name = "iPad Air M2",
                Description = "Supercharged by the M2 chip with 8-core CPU. 10.9-inch Liquid Retina display, Wi-Fi 6E, USB-C connector, Center Stage camera, and support for Apple Pencil and Magic Keyboard.",
                Price = 599.99m, Stock = 18, CategoryId = 1,
                ImageUrl = "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80"
            },

            // ── Clothing ──────────────────────────────────────────────────────
            new() {
                Name = "Premium Cotton T-Shirt",
                Description = "Crafted from 100% organic Pima cotton for an ultra-soft feel. Pre-shrunk fabric with a classic fit, reinforced stitching, and a tagless design. Available in 12 colors. Perfect for everyday wear.",
                Price = 29.99m, Stock = 120, CategoryId = 2,
                ImageUrl = "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80"
            },
            new() {
                Name = "Slim Fit Stretch Jeans",
                Description = "Modern slim fit jeans with 2% elastane for all-day comfort. Five-pocket styling, mid-rise waistband, and a clean finish. Machine washable, fade-resistant denim that gets better with every wear.",
                Price = 59.99m, Stock = 75, CategoryId = 2,
                ImageUrl = "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80"
            },
            new() {
                Name = "Nike Air Max Classic",
                Description = "Iconic Nike Air cushioning in the heel for lightweight, responsive comfort. Durable rubber outsole with waffle pattern traction. Breathable mesh upper with synthetic overlays for a secure, stylish look.",
                Price = 119.99m, Stock = 45, CategoryId = 2,
                ImageUrl = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80"
            },
            new() {
                Name = "Genuine Leather Biker Jacket",
                Description = "Full-grain cowhide leather jacket with asymmetric zipper, quilted shoulders, and snap-button lapels. YKK zippers, satin lining, and inner pockets. A timeless piece that only gets better with age.",
                Price = 219.99m, Stock = 15, CategoryId = 2,
                ImageUrl = "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&q=80"
            },

            // ── Books ─────────────────────────────────────────────────────────
            new() {
                Name = "Clean Code by Robert Martin",
                Description = "A handbook of agile software craftsmanship. Packed with case studies, refactoring examples, and heuristics to write clean, readable, and maintainable code. Essential reading for every software developer.",
                Price = 39.99m, Stock = 50, CategoryId = 3,
                ImageUrl = "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&q=80"
            },
            new() {
                Name = "The Pragmatic Programmer",
                Description = "The 20th Anniversary Edition of the classic developer guide. Covers career advice, code design philosophy, automation, pragmatic teams, and how to stay sharp in a fast-changing tech landscape.",
                Price = 44.99m, Stock = 35, CategoryId = 3,
                ImageUrl = "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=600&q=80"
            },
            new() {
                Name = "Atomic Habits",
                Description = "James Clear's #1 New York Times bestseller. A proven framework for improving every day using tiny changes that deliver remarkable results. Learn the science behind habit formation and how to build better ones.",
                Price = 18.99m, Stock = 90, CategoryId = 3,
                ImageUrl = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80"
            },

            // ── Home & Kitchen ────────────────────────────────────────────────
            new() {
                Name = "Nespresso Vertuo Next",
                Description = "Brews five cup sizes from Espresso to Alto XL with one touch. Centrifusion™ technology, 15-bar pressure system, rapid heat-up in 25 seconds, and automatic capsule ejection. Includes a complimentary 12-capsule welcome kit.",
                Price = 179.99m, Stock = 22, CategoryId = 4,
                ImageUrl = "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80"
            },
            new() {
                Name = "NutriBullet Pro 900W",
                Description = "900-watt motor extracts key nutrients from whole foods. High-torque power base with stainless steel extractor blades. Includes 32 oz large and 24 oz standard cups, two lip rings, and a flip-top to-go lid.",
                Price = 89.99m, Stock = 30, CategoryId = 4,
                ImageUrl = "https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=600&q=80"
            },
            new() {
                Name = "Instant Pot Duo 7-in-1",
                Description = "7 appliances in 1: Pressure cooker, slow cooker, rice cooker, steamer, sauté pan, yogurt maker, and warmer. 6-quart capacity, 14 smart programs, stainless steel inner pot, and easy-seal lid.",
                Price = 99.99m, Stock = 28, CategoryId = 4,
                ImageUrl = "https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&q=80"
            },

            // ── Sports ────────────────────────────────────────────────────────
            new() {
                Name = "Premium Non-Slip Yoga Mat",
                Description = "6mm thick TPE foam with double-layer design for superior cushioning and joint protection. Moisture-wicking, eco-friendly, non-toxic material. Includes carrying strap. 183cm x 61cm — perfect for all yoga styles.",
                Price = 45.99m, Stock = 60, CategoryId = 5,
                ImageUrl = "https://images.unsplash.com/photo-1601925228041-88f8e27e5ea6?w=600&q=80"
            },
            new() {
                Name = "Adjustable Dumbbell Set",
                Description = "Space-saving adjustable dumbbells replace 15 sets of weights. Dial system selects weight from 5 to 52.5 lbs in 2.5 lb increments. Molded handles with anti-slip grip. Includes two dumbbells and two storage trays.",
                Price = 149.99m, Stock = 18, CategoryId = 5,
                ImageUrl = "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&q=80"
            },
            new() {
                Name = "Resistance Bands Set (11 Pcs)",
                Description = "Complete set with 5 resistance levels (10–50 lbs), 2 foam handles, 2 ankle straps, 1 door anchor, and a carrying bag. Natural latex bands for full-body workout. Ideal for home gym, physical therapy, and travel.",
                Price = 24.99m, Stock = 90, CategoryId = 5,
                ImageUrl = "https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=600&q=80"
            },
        };

        db.Products.AddRange(products);
        await db.SaveChangesAsync();
    }
}
