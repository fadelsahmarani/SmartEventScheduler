using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Infrastructure.Services;

public class SchedulerChatToolExecutor : IChatToolExecutor
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;
    private readonly IMicrosoftGraphService _microsoftGraphService;
    private readonly IGoogleCalendarService _googleCalendarService;
    private readonly IEncryptionService _encryptionService;
    private readonly ITokenRefreshService _tokenRefreshService;
    private readonly ILogger<SchedulerChatToolExecutor> _logger;

    public SchedulerChatToolExecutor(
        ISmartEventSchedulerDbContext context,
        ICurrentUserService currentUserService,
        IMicrosoftGraphService microsoftGraphService,
        IGoogleCalendarService googleCalendarService,
        IEncryptionService encryptionService,
        ITokenRefreshService tokenRefreshService,
        ILogger<SchedulerChatToolExecutor> logger)
    {
        _context = context;
        _currentUserService = currentUserService;
        _microsoftGraphService = microsoftGraphService;
        _googleCalendarService = googleCalendarService;
        _encryptionService = encryptionService;
        _tokenRefreshService = tokenRefreshService;
        _logger = logger;
    }

    public object GetToolDeclarations()
    {
        return new[]
        {
            new
            {
                functionDeclarations = new object[]
                {
                    new
                    {
                        name = "list_events",
                        description = "List events within a date range. Use this when the user asks about their schedule, upcoming events, or events on a specific date.",
                        parameters = new
                        {
                            type = "object",
                            properties = new
                            {
                                from_date = new { type = "string", description = "Start date in ISO 8601 format (e.g. 2024-01-15)" },
                                to_date = new { type = "string", description = "End date in ISO 8601 format (e.g. 2024-01-20)" },
                                search = new { type = "string", description = "Optional search term to filter events by title" }
                            },
                            required = new[] { "from_date", "to_date" }
                        }
                    },
                    new
                    {
                        name = "add_event",
                        description = "Create a new event. Use this when the user wants to schedule a new event or meeting.",
                        parameters = new
                        {
                            type = "object",
                            properties = new
                            {
                                title = new { type = "string", description = "Event title" },
                                description = new { type = "string", description = "Event description" },
                                location = new { type = "string", description = "Event location" },
                                start_date_time = new { type = "string", description = "Start date and time in ISO 8601 format (e.g. 2024-01-15T14:00:00Z)" },
                                end_date_time = new { type = "string", description = "End date and time in ISO 8601 format (e.g. 2024-01-15T15:00:00Z)" },
                                provider = new { type = "string", description = "Where to create the event: 'Local' (default), 'Teams' (with Teams meeting link), or 'Google' (with Google Meet link)" }
                            },
                            required = new[] { "title", "start_date_time", "end_date_time" }
                        }
                    },
                    new
                    {
                        name = "get_event_details",
                        description = "Get full details about a specific event including invitations and RSVP statuses.",
                        parameters = new
                        {
                            type = "object",
                            properties = new
                            {
                                event_id = new { type = "integer", description = "The ID of the event to look up" }
                            },
                            required = new[] { "event_id" }
                        }
                    },
                    new
                    {
                        name = "find_free_slots",
                        description = "Find available time slots on a given date. Use this when the user wants to find a free time to schedule something.",
                        parameters = new
                        {
                            type = "object",
                            properties = new
                            {
                                date = new { type = "string", description = "Date to check in ISO 8601 format (e.g. 2024-01-15)" },
                                duration_minutes = new { type = "integer", description = "Desired duration in minutes (default: 60)" }
                            },
                            required = new[] { "date" }
                        }
                    }
                }
            }
        };
    }

    public async Task<object> ExecuteAsync(string toolName, JsonElement args, CancellationToken ct = default)
    {
        return toolName switch
        {
            "list_events" => await ListEvents(args, ct),
            "add_event" => await AddEvent(args, ct),
            "get_event_details" => await GetEventDetails(args, ct),
            "find_free_slots" => await FindFreeSlots(args, ct),
            _ => new { error = $"Unknown tool: {toolName}" }
        };
    }

    private async Task<object> ListEvents(JsonElement args, CancellationToken ct)
    {
        var fromDate = DateTime.Parse(args.GetProperty("from_date").GetString()!);
        var toDate = DateTime.Parse(args.GetProperty("to_date").GetString()!).AddDays(1);
        var search = args.TryGetProperty("search", out var searchEl) ? searchEl.GetString() : null;

        var userId = _currentUserService.UserId;

        var query = _context.Events
            .Where(e => e.StartDateTime >= fromDate && e.StartDateTime < toDate);

        if (userId != null)
        {
            query = query.Where(e =>
                e.CreatedByUserId == userId.Value ||
                e.Invitations.Any(i => i.UserId == userId.Value));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(e => EF.Functions.ILike(e.Title, $"%{search}%"));
        }

        var events = await query
            .OrderBy(e => e.StartDateTime)
            .Take(20)
            .Select(e => new
            {
                id = e.Id,
                title = e.Title,
                location = e.Location,
                startDateTime = e.StartDateTime.ToString("yyyy-MM-dd HH:mm"),
                endDateTime = e.EndDateTime.ToString("yyyy-MM-dd HH:mm"),
                source = e.Source.ToString(),
                meetingLink = e.MeetingLink,
                link = $"/events/{e.Id}"
            })
            .ToListAsync(ct);

        return new { events, totalFound = events.Count };
    }

    private async Task<object> AddEvent(JsonElement args, CancellationToken ct)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return new { error = "Not authenticated" };

        var title = args.GetProperty("title").GetString()!;
        var description = args.TryGetProperty("description", out var descEl) ? descEl.GetString() : null;
        var location = args.TryGetProperty("location", out var locEl) ? locEl.GetString() : null;
        var startDateTime = DateTime.Parse(args.GetProperty("start_date_time").GetString()!);
        var endDateTime = DateTime.Parse(args.GetProperty("end_date_time").GetString()!);
        var providerStr = args.TryGetProperty("provider", out var provEl) ? provEl.GetString() : "Local";

        string? externalId = null;
        string? meetingLink = null;
        var source = EventSource.Local;

        if (providerStr == "Teams")
        {
            source = EventSource.Teams;
            try
            {
                var connection = await _context.UserConnections
                    .FirstOrDefaultAsync(c => c.UserId == userId.Value && c.Provider == ConnectionProvider.Teams, ct);

                if (connection != null)
                {
                    var accessToken = _encryptionService.Decrypt(connection.AccessToken);
                    meetingLink = await _microsoftGraphService.CreateOnlineMeetingAsync(
                        accessToken, title, startDateTime, endDateTime, ct);
                }
                else
                {
                    return new { error = "Teams is not connected. Please connect your Microsoft account first." };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create Teams meeting, falling back to local event");
                source = EventSource.Local;
            }
        }
        else if (providerStr == "Google")
        {
            source = EventSource.Google;
            try
            {
                var connection = await _context.UserConnections
                    .FirstOrDefaultAsync(c => c.UserId == userId.Value && c.Provider == ConnectionProvider.Google, ct);

                if (connection != null)
                {
                    // Refresh token if needed
                    if (connection.TokenExpiry.HasValue && connection.TokenExpiry.Value <= DateTime.UtcNow.AddMinutes(5)
                        && connection.RefreshToken != null)
                    {
                        var refreshToken = _encryptionService.Decrypt(connection.RefreshToken);
                        var refreshResult = await _tokenRefreshService.RefreshGoogleTokenAsync(refreshToken, ct);
                        if (refreshResult != null)
                        {
                            connection.AccessToken = _encryptionService.Encrypt(refreshResult.AccessToken);
                            connection.TokenExpiry = DateTime.UtcNow.AddSeconds(refreshResult.ExpiresIn);
                            await _context.SaveChangesAsync(ct);
                        }
                    }

                    var accessToken = _encryptionService.Decrypt(connection.AccessToken);
                    var result = await _googleCalendarService.CreateEventWithMeetAsync(accessToken,
                        new CreateExternalEventRequest
                        {
                            Title = title,
                            Description = description,
                            Location = location,
                            StartDateTime = startDateTime,
                            EndDateTime = endDateTime
                        }, ct);
                    externalId = result.ExternalId;
                    meetingLink = result.MeetingLink;
                }
                else
                {
                    return new { error = "Google Calendar is not connected. Please connect your Google account first." };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to create Google Calendar event, falling back to local event");
                source = EventSource.Local;
            }
        }

        var evt = new Domain.Entities.Event
        {
            Title = title,
            Description = description,
            Location = location,
            StartDateTime = startDateTime,
            EndDateTime = endDateTime,
            Source = source,
            ExternalId = externalId,
            MeetingLink = meetingLink,
            CreatedByUserId = userId.Value
        };

        var fellBackToLocal = providerStr != "Local" && source == EventSource.Local;

        _context.Events.Add(evt);
        await _context.SaveChangesAsync(ct);

        return new
        {
            success = true,
            warning = fellBackToLocal ? $"Failed to create on {providerStr}. Event was saved locally only, NOT on {providerStr}." : (string?)null,
            @event = new
            {
                id = evt.Id,
                title = evt.Title,
                startDateTime = evt.StartDateTime.ToString("yyyy-MM-dd HH:mm"),
                endDateTime = evt.EndDateTime.ToString("yyyy-MM-dd HH:mm"),
                source = evt.Source.ToString(),
                meetingLink = evt.MeetingLink,
                link = $"/events/{evt.Id}"
            }
        };
    }

    private async Task<object> GetEventDetails(JsonElement args, CancellationToken ct)
    {
        var eventId = args.GetProperty("event_id").GetInt32();

        var evt = await _context.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Invitations)
            .ThenInclude(i => i.User)
            .FirstOrDefaultAsync(e => e.Id == eventId, ct);

        if (evt == null)
            return new { found = false, message = $"No event found with ID {eventId}" };

        return new
        {
            found = true,
            @event = new
            {
                id = evt.Id,
                title = evt.Title,
                description = evt.Description,
                location = evt.Location,
                startDateTime = evt.StartDateTime.ToString("yyyy-MM-dd HH:mm"),
                endDateTime = evt.EndDateTime.ToString("yyyy-MM-dd HH:mm"),
                source = evt.Source.ToString(),
                meetingLink = evt.MeetingLink,
                createdBy = evt.CreatedByUser.FullName,
                link = $"/events/{evt.Id}",
                invitations = evt.Invitations.Select(i => new
                {
                    userName = i.User.FullName,
                    status = i.RSVPStatus.ToString()
                })
            }
        };
    }

    private async Task<object> FindFreeSlots(JsonElement args, CancellationToken ct)
    {
        var date = DateTime.Parse(args.GetProperty("date").GetString()!).Date;
        var durationMinutes = args.TryGetProperty("duration_minutes", out var durEl) ? durEl.GetInt32() : 60;

        var userId = _currentUserService.UserId;
        if (userId == null)
            return new { error = "Not authenticated" };

        var dayStart = date.AddHours(8);
        var dayEnd = date.AddHours(18);

        var events = await _context.Events
            .Where(e => e.StartDateTime.Date == date &&
                (e.CreatedByUserId == userId.Value ||
                 e.Invitations.Any(i => i.UserId == userId.Value)))
            .OrderBy(e => e.StartDateTime)
            .Select(e => new { e.StartDateTime, e.EndDateTime })
            .ToListAsync(ct);

        var freeSlots = new List<object>();
        var current = dayStart;

        foreach (var evt in events)
        {
            if (evt.StartDateTime > current && (evt.StartDateTime - current).TotalMinutes >= durationMinutes)
            {
                freeSlots.Add(new
                {
                    start = current.ToString("HH:mm"),
                    end = evt.StartDateTime.ToString("HH:mm"),
                    durationMinutes = (int)(evt.StartDateTime - current).TotalMinutes
                });
            }
            if (evt.EndDateTime > current)
                current = evt.EndDateTime;
        }

        if (current < dayEnd && (dayEnd - current).TotalMinutes >= durationMinutes)
        {
            freeSlots.Add(new
            {
                start = current.ToString("HH:mm"),
                end = dayEnd.ToString("HH:mm"),
                durationMinutes = (int)(dayEnd - current).TotalMinutes
            });
        }

        return new
        {
            date = date.ToString("yyyy-MM-dd"),
            requestedDurationMinutes = durationMinutes,
            freeSlots,
            totalFreeSlots = freeSlots.Count
        };
    }
}
