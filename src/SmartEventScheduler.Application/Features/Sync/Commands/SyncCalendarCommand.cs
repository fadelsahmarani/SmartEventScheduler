using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Sync.Commands;

public record SyncCalendarCommand(ConnectionProvider Provider) : IRequest<Result<int>>;

public class SyncCalendarCommandHandler : IRequestHandler<SyncCalendarCommand, Result<int>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;
    private readonly ISyncService _syncService;
    private readonly IEncryptionService _encryptionService;
    private readonly IMicrosoftGraphService _microsoftGraphService;
    private readonly IGoogleCalendarService _googleCalendarService;
    private readonly ITokenRefreshService _tokenRefreshService;

    public SyncCalendarCommandHandler(
        ISmartEventSchedulerDbContext context,
        ICurrentUserService currentUserService,
        ISyncService syncService,
        IEncryptionService encryptionService,
        IMicrosoftGraphService microsoftGraphService,
        IGoogleCalendarService googleCalendarService,
        ITokenRefreshService tokenRefreshService)
    {
        _context = context;
        _currentUserService = currentUserService;
        _syncService = syncService;
        _encryptionService = encryptionService;
        _microsoftGraphService = microsoftGraphService;
        _googleCalendarService = googleCalendarService;
        _tokenRefreshService = tokenRefreshService;
    }

    public async Task<Result<int>> Handle(SyncCalendarCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<int>.Failure("Not authenticated", 401);

        var connection = await _context.UserConnections
            .FirstOrDefaultAsync(c => c.UserId == userId.Value && c.Provider == request.Provider, cancellationToken);

        if (connection == null)
            return Result<int>.Failure($"No {request.Provider} connection found. Please connect first.", 400);

        // Refresh token if expired or about to expire
        if (connection.TokenExpiry.HasValue && connection.TokenExpiry.Value <= DateTime.UtcNow.AddMinutes(5)
            && connection.RefreshToken != null)
        {
            var refreshToken = _encryptionService.Decrypt(connection.RefreshToken);
            var refreshResult = await _tokenRefreshService.RefreshGoogleTokenAsync(refreshToken, cancellationToken);
            if (refreshResult != null)
            {
                connection.AccessToken = _encryptionService.Encrypt(refreshResult.AccessToken);
                connection.TokenExpiry = DateTime.UtcNow.AddSeconds(refreshResult.ExpiresIn);
                await _context.SaveChangesAsync(cancellationToken);
            }
        }

        var accessToken = _encryptionService.Decrypt(connection.AccessToken);

        List<ExternalEventDto> externalEvents;
        EventSource source;

        if (request.Provider == ConnectionProvider.Teams)
        {
            externalEvents = await _microsoftGraphService.PullEventsAsync(accessToken, cancellationToken);
            source = EventSource.Teams;
        }
        else
        {
            externalEvents = await _googleCalendarService.PullEventsAsync(accessToken, cancellationToken);
            source = EventSource.Google;
        }

        var syncedCount = 0;
        foreach (var ext in externalEvents)
        {
            var existing = await _context.Events
                .FirstOrDefaultAsync(e => e.ExternalId == ext.ExternalId && e.Source == source, cancellationToken);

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
                    CreatedByUserId = userId.Value
                });
                syncedCount++;
            }
        }

        await _context.SaveChangesAsync(cancellationToken);
        return Result<int>.Success(syncedCount);
    }
}
