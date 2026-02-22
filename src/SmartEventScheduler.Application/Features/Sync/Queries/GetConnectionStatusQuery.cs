using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Sync.Queries;

public class ConnectionStatusDto
{
    public ConnectionProvider Provider { get; set; }
    public bool IsConnected { get; set; }
    public DateTime? ConnectedAt { get; set; }
    public DateTime? TokenExpiry { get; set; }
}

public record GetConnectionStatusQuery() : IRequest<Result<List<ConnectionStatusDto>>>;

public class GetConnectionStatusQueryHandler : IRequestHandler<GetConnectionStatusQuery, Result<List<ConnectionStatusDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public GetConnectionStatusQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<List<ConnectionStatusDto>>> Handle(GetConnectionStatusQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<List<ConnectionStatusDto>>.Failure("Not authenticated", 401);

        var connections = await _context.UserConnections
            .Where(c => c.UserId == userId.Value)
            .ToListAsync(cancellationToken);

        var statuses = new List<ConnectionStatusDto>
        {
            new()
            {
                Provider = ConnectionProvider.Teams,
                IsConnected = connections.Any(c => c.Provider == ConnectionProvider.Teams),
                ConnectedAt = connections.FirstOrDefault(c => c.Provider == ConnectionProvider.Teams)?.ConnectedAt,
                TokenExpiry = connections.FirstOrDefault(c => c.Provider == ConnectionProvider.Teams)?.TokenExpiry
            },
            new()
            {
                Provider = ConnectionProvider.Google,
                IsConnected = connections.Any(c => c.Provider == ConnectionProvider.Google),
                ConnectedAt = connections.FirstOrDefault(c => c.Provider == ConnectionProvider.Google)?.ConnectedAt,
                TokenExpiry = connections.FirstOrDefault(c => c.Provider == ConnectionProvider.Google)?.TokenExpiry
            }
        };

        return Result<List<ConnectionStatusDto>>.Success(statuses);
    }
}
