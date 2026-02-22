using EventScheduler.Domain.Common;
using EventScheduler.Domain.Enums;

namespace EventScheduler.Domain.Entities;

public class ChatMessage : BaseEntity
{
    public Guid ChatSessionId { get; set; }
    public ChatRole Role { get; set; }
    public string Content { get; set; } = default!;
    public DateTime SentAt { get; set; } = DateTime.UtcNow;

    public ChatSession ChatSession { get; set; } = default!;
}
