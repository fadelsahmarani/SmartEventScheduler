using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Infrastructure.Jobs;

public class SyncWatchdogJob
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly IBackgroundJobService _backgroundJobService;
    private readonly ILogger<SyncWatchdogJob> _logger;

    public SyncWatchdogJob(
        ISmartEventSchedulerDbContext context,
        IBackgroundJobService backgroundJobService,
        ILogger<SyncWatchdogJob> logger)
    {
        _context = context;
        _backgroundJobService = backgroundJobService;
        _logger = logger;
    }

    public async Task ExecuteAsync()
    {
        _logger.LogInformation("Sync watchdog running — checking token expiry");

        var expiringSoon = await _context.UserConnections
            .Where(c => c.TokenExpiry != null && c.TokenExpiry < DateTime.UtcNow.AddHours(1))
            .ToListAsync();

        foreach (var connection in expiringSoon)
        {
            _logger.LogWarning(
                "Token for user {UserId} provider {Provider} expires at {Expiry}",
                connection.UserId, connection.Provider, connection.TokenExpiry);
        }
    }
}
