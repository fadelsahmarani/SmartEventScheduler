using SmartEventScheduler.Domain.Entities;

namespace SmartEventScheduler.Application.Interfaces;

public interface IJwtTokenService
{
    string GenerateToken(User user, IList<string> roles);
}
