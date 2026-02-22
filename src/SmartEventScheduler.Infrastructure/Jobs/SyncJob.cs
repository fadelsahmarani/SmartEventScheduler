using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Infrastructure.Jobs;

public class SyncJob
{
    private readonly ISyncService _syncService;
    private readonly ILogger<SyncJob> _logger;

    public SyncJob(ISyncService syncService, ILogger<SyncJob> logger)
    {
        _syncService = syncService;
        _logger = logger;
    }

    public async Task ExecuteAsync(int userId, ConnectionProvider provider)
    {
        try
        {
            _logger.LogInformation("Starting calendar sync for user {UserId}, provider {Provider}", userId, provider);

            if (provider == ConnectionProvider.Teams)
                await _syncService.SyncTeamsEventsAsync(userId);
            else
                await _syncService.SyncGoogleEventsAsync(userId);

            _logger.LogInformation("Calendar sync completed for user {UserId}, provider {Provider}", userId, provider);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Calendar sync failed for user {UserId}, provider {Provider}", userId, provider);
            throw;
        }
    }
}
