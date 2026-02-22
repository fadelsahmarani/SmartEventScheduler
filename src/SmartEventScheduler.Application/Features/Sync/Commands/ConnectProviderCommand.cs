using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Sync.Commands;

public record ConnectProviderCommand(
    ConnectionProvider Provider,
    string AccessToken,
    string? RefreshToken,
    DateTime? TokenExpiry
) : IRequest<Result<bool>>;

public class ConnectProviderCommandValidator : AbstractValidator<ConnectProviderCommand>
{
    public ConnectProviderCommandValidator()
    {
        RuleFor(x => x.Provider).IsInEnum();
        RuleFor(x => x.AccessToken).NotEmpty();
    }
}

public class ConnectProviderCommandHandler : IRequestHandler<ConnectProviderCommand, Result<bool>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;
    private readonly IEncryptionService _encryptionService;

    public ConnectProviderCommandHandler(
        ISmartEventSchedulerDbContext context,
        ICurrentUserService currentUserService,
        IEncryptionService encryptionService)
    {
        _context = context;
        _currentUserService = currentUserService;
        _encryptionService = encryptionService;
    }

    public async Task<Result<bool>> Handle(ConnectProviderCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<bool>.Failure("Not authenticated", 401);

        var existing = await _context.UserConnections
            .FirstOrDefaultAsync(c => c.UserId == userId.Value && c.Provider == request.Provider, cancellationToken);

        if (existing != null)
        {
            existing.AccessToken = _encryptionService.Encrypt(request.AccessToken);
            existing.RefreshToken = request.RefreshToken != null ? _encryptionService.Encrypt(request.RefreshToken) : null;
            existing.TokenExpiry = request.TokenExpiry;
            existing.ConnectedAt = DateTime.UtcNow;
        }
        else
        {
            _context.UserConnections.Add(new UserConnection
            {
                UserId = userId.Value,
                Provider = request.Provider,
                AccessToken = _encryptionService.Encrypt(request.AccessToken),
                RefreshToken = request.RefreshToken != null ? _encryptionService.Encrypt(request.RefreshToken) : null,
                TokenExpiry = request.TokenExpiry,
                ConnectedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
        return Result<bool>.Success(true);
    }
}
