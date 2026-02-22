using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Application.Features.Events.Commands;

public record DeleteEventCommand(int Id) : IRequest<Result<bool>>;

public class DeleteEventCommandHandler : IRequestHandler<DeleteEventCommand, Result<bool>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public DeleteEventCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<bool>> Handle(DeleteEventCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<bool>.Failure("Not authenticated", 401);

        var evt = await _context.Events
            .Include(e => e.Invitations)
            .FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken);

        if (evt == null)
            return Result<bool>.Failure("Event not found", 404);

        if (evt.CreatedByUserId != userId.Value)
            return Result<bool>.Failure("You can only delete your own events", 403);

        _context.Events.Remove(evt);
        await _context.SaveChangesAsync(cancellationToken);

        return Result<bool>.Success(true);
    }
}
