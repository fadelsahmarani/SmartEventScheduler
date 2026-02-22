using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Infrastructure.Services;

public class SyncService : ISyncService
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly IEncryptionService _encryptionService;
    private readonly IMicrosoftGraphService _microsoftGraphService;
    private readonly IGoogleCalendarService _googleCalendarService;
    private readonly ILogger<SyncService> _logger;

    public SyncService(
        ISmartEventSchedulerDbContext context,
        IEncryptionService encryptionService,
        IMicrosoftGraphService microsoftGraphService,
        IGoogleCalendarService googleCalendarService,
        ILogger<SyncService> logger)
    {
        _context = context;
        _encryptionService = encryptionService;
        _microsoftGraphService = microsoftGraphService;
        _googleCalendarService = googleCalendarService;
        _logger = logger;
    }

    public async Task SyncTeamsEventsAsync(int userId, CancellationToken ct = default)
    {
        var connection = await _context.UserConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.Provider == ConnectionProvider.Teams, ct);

        if (connection == null)
            throw new InvalidOperationException("Teams connection not found");

        var accessToken = _encryptionService.Decrypt(connection.AccessToken);
        var externalEvents = await _microsoftGraphService.PullEventsAsync(accessToken, ct);

        await UpsertEvents(userId, externalEvents, EventSource.Teams, ct);
    }

    public async Task SyncGoogleEventsAsync(int userId, CancellationToken ct = default)
    {
        var connection = await _context.UserConnections
            .FirstOrDefaultAsync(c => c.UserId == userId && c.Provider == ConnectionProvider.Google, ct);

        if (connection == null)
            throw new InvalidOperationException("Google Calendar connection not found");

        var accessToken = _encryptionService.Decrypt(connection.AccessToken);
        var externalEvents = await _googleCalendarService.PullEventsAsync(accessToken, ct);

        await UpsertEvents(userId, externalEvents, EventSource.Google, ct);
    }

    private async Task UpsertEvents(int userId, List<ExternalEventDto> externalEvents, EventSource source, CancellationToken ct)
    {
        foreach (var ext in externalEvents)
        {
            var existing = await _context.Events
                .FirstOrDefaultAsync(e => e.ExternalId == ext.ExternalId && e.Source == source, ct);

            if (existing != null)
            {
                existing.Title = ext.Title;
                existing.Description = ext.Description;
                existing.StartDateTime = ext.StartDateTime;
                existing.EndDateTime = ext.EndDateTime;
                existing.Location = ext.Location;
                existing.MeetingLink = ext.MeetingLink;
            }
            else
            {
                _context.Events.Add(new Domain.Entities.Event
                {
                    Title = ext.Title,
                    Description = ext.Description,
                    Location = ext.Location,
                    StartDateTime = ext.StartDateTime,
                    EndDateTime = ext.EndDateTime,
                    Source = source,
                    ExternalId = ext.ExternalId,
                    MeetingLink = ext.MeetingLink,
                    CreatedByUserId = userId
                });
            }
        }

        await _context.SaveChangesAsync(ct);
        _logger.LogInformation("Synced {Count} events from {Source} for user {UserId}", externalEvents.Count, source, userId);
    }
}
