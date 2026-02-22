using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Events.DTOs;

public class EventListItemDto
{
    public int Id { get; set; }
    public string Title { get; set; } = default!;
    public string? Location { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public EventSource Source { get; set; }
    public string? MeetingLink { get; set; }
    public string CreatedByName { get; set; } = default!;
    public int InvitationCount { get; set; }
}

public class EventDetailDto
{
    public int Id { get; set; }
    public string Title { get; set; } = default!;
    public string? Description { get; set; }
    public string? Location { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public EventSource Source { get; set; }
    public string? ExternalId { get; set; }
    public string? MeetingLink { get; set; }
    public int CreatedByUserId { get; set; }
    public string CreatedByName { get; set; } = default!;
    public DateTime CreatedAt { get; set; }
    public List<InvitationDto> Invitations { get; set; } = new();
}

public class InvitationDto
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string UserFullName { get; set; } = default!;
    public string UserEmail { get; set; } = default!;
    public RSVPStatus RSVPStatus { get; set; }
    public DateTime InvitedAt { get; set; }
    public DateTime? RespondedAt { get; set; }
}

public class UpcomingEventDto
{
    public int Id { get; set; }
    public string Title { get; set; } = default!;
    public string? Location { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public EventSource Source { get; set; }
    public string? MeetingLink { get; set; }
}
