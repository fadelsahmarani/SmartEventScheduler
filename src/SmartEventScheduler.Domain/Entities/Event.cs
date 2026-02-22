using SmartEventScheduler.Domain.Common;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Domain.Entities;

public class Event : BaseEntity
{
    public string Title { get; set; } = default!;
    public string? Description { get; set; }
    public string? Location { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public EventSource Source { get; set; } = EventSource.Local;
    public string? ExternalId { get; set; }
    public string? MeetingLink { get; set; }
    public int CreatedByUserId { get; set; }

    public User CreatedByUser { get; set; } = default!;
    public ICollection<Invitation> Invitations { get; set; } = new List<Invitation>();
}
