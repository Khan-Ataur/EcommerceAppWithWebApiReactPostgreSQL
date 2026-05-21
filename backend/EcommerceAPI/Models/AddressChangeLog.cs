namespace EcommerceAPI.Models;

public class AddressChangeLog
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string? OldAddress { get; set; }
    public string? NewAddress { get; set; }
    public string? OldPhone { get; set; }
    public string? NewPhone { get; set; }
    public string ChangeType { get; set; } = "AddressUpdate"; // AddressUpdate | PhoneUpdate | ProfileUpdate
    public string? ChangedByIp { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
}
