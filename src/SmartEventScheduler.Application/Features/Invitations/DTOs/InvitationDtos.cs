using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Invitations.DTOs;

public class MyInvitationDto
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public string EventTitle { get; set; } = default!;
    public DateTime EventStartDateTime { get; set; }
    public DateTime EventEndDateTime { get; set; }
    public string? EventLocation { get; set; }
    public string? MeetingLink { get; set; }
    public string InvitedByName { get; set; } = default!;
    public RSVPStatus RSVPStatus { get; set; }
    public DateTime InvitedAt { get; set; }
    public DateTime? RespondedAt { get; set; }
}
