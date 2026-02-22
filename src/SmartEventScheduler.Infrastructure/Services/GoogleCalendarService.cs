using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Infrastructure.Services;

public class GoogleCalendarService : IGoogleCalendarService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<GoogleCalendarService> _logger;

    public GoogleCalendarService(IHttpClientFactory httpClientFactory, ILogger<GoogleCalendarService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public async Task<List<ExternalEventDto>> PullEventsAsync(string accessToken, CancellationToken ct = default)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        var now = DateTime.UtcNow;
        var endDate = now.AddMonths(3);
        var url = $"https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin={now:yyyy-MM-ddTHH:mm:ssZ}&timeMax={endDate:yyyy-MM-ddTHH:mm:ssZ}&orderBy=startTime&singleEvents=true&maxResults=100";

        var response = await client.GetAsync(url, ct);
        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("Google Calendar pull events failed: {StatusCode} {Error}", response.StatusCode, error);
            return [];
        }

        var json = await response.Content.ReadAsStringAsync(ct);
        using var doc = JsonDocument.Parse(json);
        var events = new List<ExternalEventDto>();

        if (doc.RootElement.TryGetProperty("items", out var items))
        {
            foreach (var item in items.EnumerateArray())
            {
                var startProp = item.GetProperty("start");
                var endProp = item.GetProperty("end");

                var startStr = startProp.TryGetProperty("dateTime", out var sdt) ? sdt.GetString() : startProp.GetProperty("date").GetString();
                var endStr = endProp.TryGetProperty("dateTime", out var edt) ? edt.GetString() : endProp.GetProperty("date").GetString();

                events.Add(new ExternalEventDto
                {
                    ExternalId = item.GetProperty("id").GetString()!,
                    Title = item.TryGetProperty("summary", out var sum) ? sum.GetString() ?? "Untitled" : "Untitled",
                    Description = item.TryGetProperty("description", out var desc) ? desc.GetString() : null,
                    StartDateTime = DateTime.Parse(startStr!),
                    EndDateTime = DateTime.Parse(endStr!),
                    Location = item.TryGetProperty("location", out var loc) ? loc.GetString() : null,
                    MeetingLink = item.TryGetProperty("hangoutLink", out var hl) ? hl.GetString() : null
                });
            }
        }

        return events;
    }

    public async Task<ExternalEventDto> CreateEventWithMeetAsync(string accessToken, CreateExternalEventRequest request, CancellationToken ct = default)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        var body = new
        {
            summary = request.Title,
            description = request.Description ?? "",
            location = request.Location ?? "",
            start = new { dateTime = request.StartDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ"), timeZone = "UTC" },
            end = new { dateTime = request.EndDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ"), timeZone = "UTC" },
            conferenceData = new
            {
                createRequest = new
                {
                    requestId = Guid.NewGuid().ToString(),
                    conferenceSolutionKey = new { type = "hangoutsMeet" }
                }
            }
        };

        var response = await client.PostAsJsonAsync(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1",
            body, ct);

        var json = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("Google Calendar create event failed: {StatusCode} {Error}", response.StatusCode, json);
            throw new Exception($"Failed to create Google Calendar event: {response.StatusCode}");
        }

        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        return new ExternalEventDto
        {
            ExternalId = root.GetProperty("id").GetString()!,
            Title = root.TryGetProperty("summary", out var sum) ? sum.GetString()! : request.Title,
            StartDateTime = request.StartDateTime,
            EndDateTime = request.EndDateTime,
            MeetingLink = root.TryGetProperty("hangoutLink", out var hl) ? hl.GetString() : null
        };
    }
}
