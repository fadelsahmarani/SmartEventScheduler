using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Interfaces;

public interface IBackgroundJobService
{
    void EnqueueCalendarSync(int userId, ConnectionProvider provider);
}
