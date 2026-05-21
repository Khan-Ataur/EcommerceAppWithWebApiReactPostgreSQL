namespace EcommerceAPI.Services.Payments;

public record PaymentRequest(
    int OrderId,
    decimal Amount,
    Dictionary<string, string> Details);

public record PaymentResult(
    bool Success,
    string Status,                  // "Completed" | "Pending" | "Failed"
    string? TransactionId,
    string? PayerReference,
    string? GatewayResponse,
    string? FailureReason);

public interface IPaymentGateway
{
    /// <summary>Method identifier matching Payment.Method (COD, Card, Bkash, Nagad, Rocket)</summary>
    string Method { get; }

    /// <summary>Human-readable display name</summary>
    string DisplayName { get; }

    Task<PaymentResult> ProcessAsync(PaymentRequest request, CancellationToken ct = default);
}

public interface IPaymentGatewayResolver
{
    IPaymentGateway Resolve(string method);
    IEnumerable<IPaymentGateway> All();
}

public class PaymentGatewayResolver(IEnumerable<IPaymentGateway> gateways) : IPaymentGatewayResolver
{
    private readonly Dictionary<string, IPaymentGateway> _byMethod = gateways
        .ToDictionary(g => g.Method, StringComparer.OrdinalIgnoreCase);

    public IPaymentGateway Resolve(string method) =>
        _byMethod.TryGetValue(method, out var gw)
            ? gw
            : throw new InvalidOperationException($"Unsupported payment method: {method}");

    public IEnumerable<IPaymentGateway> All() => _byMethod.Values;
}
