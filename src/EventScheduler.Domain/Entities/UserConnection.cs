using EventScheduler.Domain.Common;
using EventScheduler.Domain.Enums;

namespace EventScheduler.Domain.Entities;

public class UserConnection : BaseEntity
{
    public int UserId { get; set; }
    public ConnectionProvider Provider { get; set; }
    public string AccessToken { get; set; } = default!;
    public string? RefreshToken { get; set; }
    public DateTime? TokenExpiry { get; set; }
    public DateTime ConnectedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = default!;
}
