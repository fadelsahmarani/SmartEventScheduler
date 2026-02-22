namespace SmartEventScheduler.Application.Interfaces;

public interface IGoogleCalendarService
{
    Task<List<ExternalEventDto>> PullEventsAsync(string accessToken, CancellationToken ct = default);
    Task<ExternalEventDto> CreateEventWithMeetAsync(string accessToken, CreateExternalEventRequest request, CancellationToken ct = default);
}
