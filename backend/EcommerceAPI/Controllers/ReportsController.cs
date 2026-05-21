using EcommerceAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Roles = "Admin")]
public class ReportsController(IReportsService reportsService) : ControllerBase
{
    [HttpGet("profit-loss")]
    public async Task<IActionResult> ProfitLoss(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string groupBy = "day")
    {
        var fromDate = from ?? DateTime.UtcNow.Date.AddDays(-30);
        var toDate = to ?? DateTime.UtcNow.Date;
        var result = await reportsService.GetProfitLossAsync(fromDate, toDate, groupBy);
        return Ok(result);
    }
}
