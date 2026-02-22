namespace SmartEventScheduler.Application.Interfaces;

public interface ISyncService
{
    Task SyncTeamsEventsAsync(int userId, CancellationToken ct = default);
    Task SyncGoogleEventsAsync(int userId, CancellationToken ct = default);
}
