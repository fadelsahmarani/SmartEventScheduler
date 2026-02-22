using SmartEventScheduler.Domain.Common;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Domain.Entities;

public class User : BaseEntity
{
    public string Username { get; set; } = default!;
    public string Email { get; set; } = default!;
    public string? PasswordHash { get; set; }
    public string FullName { get; set; } = default!;
    public bool IsActive { get; set; } = true;
    public AuthProvider AuthProvider { get; set; } = AuthProvider.Local;

    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public ICollection<Invitation> Invitations { get; set; } = new List<Invitation>();
    public ICollection<Event> CreatedEvents { get; set; } = new List<Event>();
    public ICollection<UserConnection> Connections { get; set; } = new List<UserConnection>();
}
