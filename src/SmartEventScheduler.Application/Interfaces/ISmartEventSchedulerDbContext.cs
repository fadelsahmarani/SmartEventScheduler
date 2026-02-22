using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Domain.Entities;

namespace SmartEventScheduler.Application.Interfaces;

public interface ISmartEventSchedulerDbContext
{
    DbSet<User> Users { get; }
    DbSet<Role> Roles { get; }
    DbSet<UserRole> UserRoles { get; }
    DbSet<Event> Events { get; }
    DbSet<Invitation> Invitations { get; }
    DbSet<UserConnection> UserConnections { get; }
    DbSet<ChatSession> ChatSessions { get; }
    DbSet<ChatMessage> ChatMessages { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
