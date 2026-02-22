namespace SmartEventScheduler.Application.Interfaces;

public class ExternalEventDto
{
    public string ExternalId { get; set; } = default!;
    public string Title { get; set; } = default!;
    public string? Description { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public string? Location { get; set; }
    public string? MeetingLink { get; set; }
}

public class CreateExternalEventRequest
{
    public string Title { get; set; } = default!;
    public string? Description { get; set; }
    public DateTime StartDateTime { get; set; }
    public DateTime EndDateTime { get; set; }
    public string? Location { get; set; }
}

public interface IMicrosoftGraphService
{
    Task<List<ExternalEventDto>> PullEventsAsync(string accessToken, CancellationToken ct = default);
    Task<ExternalEventDto> CreateEventAsync(string accessToken, CreateExternalEventRequest request, CancellationToken ct = default);
    Task<string> CreateOnlineMeetingAsync(string accessToken, string subject, DateTime startDateTime, DateTime endDateTime, CancellationToken ct = default);
}
