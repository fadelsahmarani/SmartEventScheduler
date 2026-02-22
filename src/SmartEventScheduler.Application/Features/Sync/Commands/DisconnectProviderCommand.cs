using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Sync.Commands;

public record DisconnectProviderCommand(ConnectionProvider Provider) : IRequest<Result<bool>>;

public class DisconnectProviderCommandHandler : IRequestHandler<DisconnectProviderCommand, Result<bool>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public DisconnectProviderCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<bool>> Handle(DisconnectProviderCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<bool>.Failure("Not authenticated", 401);

        var connection = await _context.UserConnections
            .FirstOrDefaultAsync(c => c.UserId == userId.Value && c.Provider == request.Provider, cancellationToken);

        if (connection == null)
            return Result<bool>.Failure("Connection not found", 404);

        _context.UserConnections.Remove(connection);
        await _context.SaveChangesAsync(cancellationToken);

        return Result<bool>.Success(true);
    }
}
