using Hangfire;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;
using SmartEventScheduler.Infrastructure.Jobs;

namespace SmartEventScheduler.Infrastructure.Services;

public class HangfireBackgroundJobService : IBackgroundJobService
{
    public void EnqueueCalendarSync(int userId, ConnectionProvider provider)
    {
        BackgroundJob.Enqueue<SyncJob>(job => job.ExecuteAsync(userId, provider));
    }
}
