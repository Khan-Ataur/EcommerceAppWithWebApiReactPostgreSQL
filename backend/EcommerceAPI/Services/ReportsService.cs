using EcommerceAPI.Data;
using EcommerceAPI.DTOs;
using Microsoft.EntityFrameworkCore;

namespace EcommerceAPI.Services;

public interface IReportsService
{
    Task<ProfitLossSummaryDto> GetProfitLossAsync(DateTime from, DateTime to, string groupBy);
}

public class ReportsService(AppDbContext db) : IReportsService
{
    public async Task<ProfitLossSummaryDto> GetProfitLossAsync(DateTime from, DateTime to, string groupBy)
    {
        // Normalize range — inclusive day boundaries in UTC
        var fromUtc = DateTime.SpecifyKind(from.Date, DateTimeKind.Utc);
        var toUtc = DateTime.SpecifyKind(to.Date.AddDays(1).AddTicks(-1), DateTimeKind.Utc);
        groupBy = groupBy?.ToLowerInvariant() == "month" ? "month" : "day";

        // Pull all order items in range, join order for date/status
        var rows = await db.OrderItems
            .Include(oi => oi.Order)
            .Where(oi => oi.Order.CreatedAt >= fromUtc
                      && oi.Order.CreatedAt <= toUtc
                      && oi.Order.Status != "Cancelled")
            .Select(oi => new
            {
                oi.Order.CreatedAt,
                oi.Quantity,
                oi.UnitPrice,
                oi.UnitCost,
                oi.OrderId
            })
            .ToListAsync();

        var grouped = rows
            .GroupBy(r => groupBy == "month"
                ? r.CreatedAt.ToString("yyyy-MM")
                : r.CreatedAt.ToString("yyyy-MM-dd"))
            .OrderBy(g => g.Key)
            .Select(g =>
            {
                var revenue = g.Sum(x => x.UnitPrice * x.Quantity);
                var withCost = g.Where(x => x.UnitCost.HasValue).ToList();
                var cost = withCost.Sum(x => (x.UnitCost ?? 0m) * x.Quantity);
                var profit = revenue - cost;
                var margin = revenue > 0 ? Math.Round((profit / revenue) * 100m, 2) : 0m;
                return new ProfitLossBucketDto(
                    Period: g.Key,
                    Revenue: Math.Round(revenue, 2),
                    Cost: Math.Round(cost, 2),
                    Profit: Math.Round(profit, 2),
                    Margin: margin,
                    OrderCount: g.Select(x => x.OrderId).Distinct().Count(),
                    ItemsSold: g.Sum(x => x.Quantity),
                    ItemsWithCost: withCost.Sum(x => x.Quantity));
            })
            .ToList();

        var totalRevenue = grouped.Sum(b => b.Revenue);
        var totalCost = grouped.Sum(b => b.Cost);
        var totalProfit = totalRevenue - totalCost;
        var avgMargin = totalRevenue > 0
            ? Math.Round((totalProfit / totalRevenue) * 100m, 2)
            : 0m;
        var totalOrders = rows.Select(r => r.OrderId).Distinct().Count();
        var totalItems = rows.Sum(r => r.Quantity);
        var itemsMissingCost = rows.Where(r => !r.UnitCost.HasValue).Sum(r => r.Quantity);

        return new ProfitLossSummaryDto(
            From: fromUtc,
            To: toUtc,
            GroupBy: groupBy,
            TotalRevenue: Math.Round(totalRevenue, 2),
            TotalCost: Math.Round(totalCost, 2),
            TotalProfit: Math.Round(totalProfit, 2),
            AverageMargin: avgMargin,
            TotalOrders: totalOrders,
            TotalItemsSold: totalItems,
            ItemsMissingCost: itemsMissingCost,
            Buckets: grouped);
    }
}
