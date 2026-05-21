using System.Text.Json;

namespace EcommerceAPI.Services.Payments;

/// <summary>
/// Cash on Delivery — no online charge; payment is collected when courier delivers.
/// Status starts Pending; admin marks Completed once delivered.
/// </summary>
public class CodPaymentGateway : IPaymentGateway
{
    public string Method => "COD";
    public string DisplayName => "Cash on Delivery";

    public Task<PaymentResult> ProcessAsync(PaymentRequest request, CancellationToken ct = default)
    {
        var txn = $"COD-{Guid.NewGuid():N}".Substring(0, 16).ToUpper();
        return Task.FromResult(new PaymentResult(
            Success: true,
            Status: "Pending",
            TransactionId: txn,
            PayerReference: null,
            GatewayResponse: JsonSerializer.Serialize(new { method = "COD", note = "Payable on delivery" }),
            FailureReason: null));
    }
}

/// <summary>
/// Dummy card gateway — accepts any card with valid Luhn-ish formatting.
/// Replace this class body with real Stripe / SSLCommerz / 2C2P SDK call.
/// </summary>
public class DummyCardGateway : IPaymentGateway
{
    public string Method => "Card";
    public string DisplayName => "Credit / Debit Card";

    public async Task<PaymentResult> ProcessAsync(PaymentRequest request, CancellationToken ct = default)
    {
        await Task.Delay(600, ct); // simulate gateway latency

        request.Details.TryGetValue("cardNumber", out var card);
        request.Details.TryGetValue("cardHolder", out var holder);
        var digits = new string((card ?? "").Where(char.IsDigit).ToArray());

        if (digits.Length < 13 || digits.Length > 19)
            return new PaymentResult(false, "Failed", null, null, null, "Invalid card number length.");

        // Reject cards ending in 0000 to demo failure path
        if (digits.EndsWith("0000"))
            return new PaymentResult(false, "Failed", null, null,
                JsonSerializer.Serialize(new { reason = "Test failure card" }),
                "Card declined by issuer (demo).");

        var masked = digits.Length >= 4 ? "**** **** **** " + digits[^4..] : digits;
        var txn = $"CARD-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}";
        return new PaymentResult(
            Success: true,
            Status: "Completed",
            TransactionId: txn,
            PayerReference: masked,
            GatewayResponse: JsonSerializer.Serialize(new { method = "Card", holder, masked, simulated = true }),
            FailureReason: null);
    }
}

/// <summary>
/// Generic dummy mobile financial service gateway (Bkash / Nagad / Rocket).
/// Replace ProcessAsync body with real provider SDK when going live.
/// </summary>
public abstract class DummyMfsGateway : IPaymentGateway
{
    public abstract string Method { get; }
    public abstract string DisplayName { get; }
    protected abstract string Prefix { get; }

    public async Task<PaymentResult> ProcessAsync(PaymentRequest request, CancellationToken ct = default)
    {
        await Task.Delay(500, ct);

        request.Details.TryGetValue("phone", out var phone);
        request.Details.TryGetValue("pin", out var pin);
        var digits = new string((phone ?? "").Where(char.IsDigit).ToArray());

        // BD mobile numbers: 11 digits starting with 01 (or +88 prefix)
        if (digits.Length < 11)
            return new PaymentResult(false, "Failed", null, null, null,
                $"Invalid {DisplayName} account number.");

        if (string.IsNullOrEmpty(pin) || pin.Length < 4)
            return new PaymentResult(false, "Failed", null, null, null, "Invalid PIN.");

        // PIN ending in 0000 simulates declined
        if (pin.EndsWith("0000"))
            return new PaymentResult(false, "Failed", null, null,
                JsonSerializer.Serialize(new { reason = "Insufficient balance" }),
                "Insufficient balance (demo).");

        var txn = $"{Prefix}{DateTime.UtcNow:yyyyMMddHHmmss}{Random.Shared.Next(100, 999)}";
        var masked = digits.Length >= 11 ? digits[..3] + "****" + digits[^4..] : digits;

        return new PaymentResult(
            Success: true,
            Status: "Completed",
            TransactionId: txn,
            PayerReference: masked,
            GatewayResponse: JsonSerializer.Serialize(new { method = Method, masked, simulated = true }),
            FailureReason: null);
    }
}

public class BkashGateway : DummyMfsGateway
{
    public override string Method => "Bkash";
    public override string DisplayName => "bKash";
    protected override string Prefix => "BKS";
}

public class NagadGateway : DummyMfsGateway
{
    public override string Method => "Nagad";
    public override string DisplayName => "Nagad";
    protected override string Prefix => "NGD";
}

public class RocketGateway : DummyMfsGateway
{
    public override string Method => "Rocket";
    public override string DisplayName => "Rocket";
    protected override string Prefix => "RKT";
}
