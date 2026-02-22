using EventScheduler.Domain.Common;
using EventScheduler.Domain.Enums;

namespace EventScheduler.Domain.Entities;

public class Invitation : BaseEntity
{
    public int UserId { get; set; }
    public int EventId { get; set; }
    public RSVPStatus RSVPStatus { get; set; } = RSVPStatus.Upcoming;
    public DateTime InvitedAt { get; set; } = DateTime.UtcNow;
    public DateTime? RespondedAt { get; set; }

    public User User { get; set; } = default!;
    public Event Event { get; set; } = default!;
}
