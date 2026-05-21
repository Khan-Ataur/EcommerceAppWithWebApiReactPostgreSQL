namespace EcommerceAPI.Models;

public class Payment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    // "COD" | "Card" | "Bkash" | "Nagad" | "Rocket"
    public string Method { get; set; } = "COD";

    // "Pending" | "Completed" | "Failed" | "Refunded"
    public string Status { get; set; } = "Pending";

    public decimal Amount { get; set; }
    public string? TransactionId { get; set; }

    // Sender phone for MFS (Bkash/Nagad/Rocket), masked card for Card
    public string? PayerReference { get; set; }

    // Free-form JSON snapshot from gateway
    public string? GatewayResponse { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
}
