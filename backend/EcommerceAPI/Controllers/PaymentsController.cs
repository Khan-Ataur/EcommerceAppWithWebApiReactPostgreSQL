using EcommerceAPI.DTOs;
using EcommerceAPI.Services.Payments;
using Microsoft.AspNetCore.Mvc;

namespace EcommerceAPI.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentsController(IPaymentGatewayResolver gateways) : ControllerBase
{
    [HttpGet("methods")]
    public IActionResult GetMethods()
    {
        var methods = gateways.All()
            .Select(g => new PaymentMethodDto(g.Method, g.DisplayName))
            .ToList();
        return Ok(methods);
    }
}
