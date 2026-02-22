using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Infrastructure.Services;

public class MicrosoftGraphService : IMicrosoftGraphService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<MicrosoftGraphService> _logger;

    public MicrosoftGraphService(IHttpClientFactory httpClientFactory, ILogger<MicrosoftGraphService> logger)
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
        var url = $"https://graph.microsoft.com/v1.0/me/events?$filter=start/dateTime ge '{now:yyyy-MM-ddTHH:mm:ss}' and start/dateTime le '{endDate:yyyy-MM-ddTHH:mm:ss}'&$orderby=start/dateTime&$top=100";

        var response = await client.GetAsync(url, ct);
        if (!response.IsSuccessStatusCode)
        {
            var error = await response.Content.ReadAsStringAsync(ct);
            _logger.LogError("MS Graph pull events failed: {StatusCode} {Error}", response.StatusCode, error);
            return [];
        }

        var json = await response.Content.ReadAsStringAsync(ct);
        using var doc = JsonDocument.Parse(json);
        var events = new List<ExternalEventDto>();

        foreach (var item in doc.RootElement.GetProperty("value").EnumerateArray())
        {
            var meetingLink = item.TryGetProperty("onlineMeeting", out var om) && om.ValueKind != JsonValueKind.Null
                ? om.TryGetProperty("joinUrl", out var ju) ? ju.GetString() : null
                : null;

            events.Add(new ExternalEventDto
            {
                ExternalId = item.GetProperty("id").GetString()!,
                Title = item.GetProperty("subject").GetString() ?? "Untitled",
                Description = item.TryGetProperty("bodyPreview", out var bp) ? bp.GetString() : null,
                StartDateTime = DateTime.Parse(item.GetProperty("start").GetProperty("dateTime").GetString()!),
                EndDateTime = DateTime.Parse(item.GetProperty("end").GetProperty("dateTime").GetString()!),
                Location = item.TryGetProperty("location", out var loc) && loc.TryGetProperty("displayName", out var dn) ? dn.GetString() : null,
                MeetingLink = meetingLink
            });
        }

        return events;
    }

    public async Task<ExternalEventDto> CreateEventAsync(string accessToken, CreateExternalEventRequest request, CancellationToken ct = default)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        var body = new
        {
            subject = request.Title,
            body = new { contentType = "text", content = request.Description ?? "" },
            start = new { dateTime = request.StartDateTime.ToString("yyyy-MM-ddTHH:mm:ss"), timeZone = "UTC" },
            end = new { dateTime = request.EndDateTime.ToString("yyyy-MM-ddTHH:mm:ss"), timeZone = "UTC" },
            location = new { displayName = request.Location ?? "" },
            isOnlineMeeting = true,
            onlineMeetingProvider = "teamsForBusiness"
        };

        var response = await client.PostAsJsonAsync("https://graph.microsoft.com/v1.0/me/events", body, ct);
        var json = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("MS Graph create event failed: {StatusCode} {Error}", response.StatusCode, json);
            throw new Exception($"Failed to create Teams event: {response.StatusCode}");
        }

        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        return new ExternalEventDto
        {
            ExternalId = root.GetProperty("id").GetString()!,
            Title = root.GetProperty("subject").GetString()!,
            StartDateTime = request.StartDateTime,
            EndDateTime = request.EndDateTime,
            MeetingLink = root.TryGetProperty("onlineMeeting", out var om)
                ? om.TryGetProperty("joinUrl", out var ju) ? ju.GetString() : null
                : null
        };
    }

    public async Task<string> CreateOnlineMeetingAsync(string accessToken, string subject, DateTime startDateTime, DateTime endDateTime, CancellationToken ct = default)
    {
        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        var body = new
        {
            subject,
            startDateTime = startDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ"),
            endDateTime = endDateTime.ToString("yyyy-MM-ddTHH:mm:ssZ")
        };

        var response = await client.PostAsJsonAsync("https://graph.microsoft.com/v1.0/me/onlineMeetings", body, ct);
        var json = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("MS Graph create meeting failed: {StatusCode} {Error}", response.StatusCode, json);
            throw new Exception($"Failed to create Teams meeting: {response.StatusCode}");
        }

        using var doc = JsonDocument.Parse(json);
        return doc.RootElement.GetProperty("joinWebUrl").GetString()!;
    }
}
