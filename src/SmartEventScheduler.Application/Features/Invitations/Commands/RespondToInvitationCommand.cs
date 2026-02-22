using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Invitations.Commands;

public record RespondToInvitationCommand(int InvitationId, RSVPStatus RSVPStatus) : IRequest<Result<bool>>;

public class RespondToInvitationCommandValidator : AbstractValidator<RespondToInvitationCommand>
{
    public RespondToInvitationCommandValidator()
    {
        RuleFor(x => x.InvitationId).GreaterThan(0);
        RuleFor(x => x.RSVPStatus).IsInEnum();
    }
}

public class RespondToInvitationCommandHandler : IRequestHandler<RespondToInvitationCommand, Result<bool>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public RespondToInvitationCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<bool>> Handle(RespondToInvitationCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<bool>.Failure("Not authenticated", 401);

        var invitation = await _context.Invitations
            .FirstOrDefaultAsync(i => i.Id == request.InvitationId && i.UserId == userId.Value, cancellationToken);

        if (invitation == null)
            return Result<bool>.Failure("Invitation not found", 404);

        invitation.RSVPStatus = request.RSVPStatus;
        invitation.RespondedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        return Result<bool>.Success(true);
    }
}
