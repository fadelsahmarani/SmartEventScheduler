using SmartEventScheduler.Domain.Common;

namespace SmartEventScheduler.Domain.Entities;

public class ChatSession : BaseEntity
{
    public new Guid Id { get; set; } = Guid.NewGuid();
    public int? UserId { get; set; }
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;

    public User? User { get; set; }
    public ICollection<ChatMessage> Messages { get; set; } = new List<ChatMessage>();
}
