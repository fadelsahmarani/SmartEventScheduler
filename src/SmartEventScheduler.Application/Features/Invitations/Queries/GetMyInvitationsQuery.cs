using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Invitations.DTOs;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Application.Features.Invitations.Queries;

public record GetMyInvitationsQuery() : IRequest<Result<List<MyInvitationDto>>>;

public class GetMyInvitationsQueryHandler : IRequestHandler<GetMyInvitationsQuery, Result<List<MyInvitationDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public GetMyInvitationsQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<List<MyInvitationDto>>> Handle(GetMyInvitationsQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<List<MyInvitationDto>>.Failure("Not authenticated", 401);

        var invitations = await _context.Invitations
            .Where(i => i.UserId == userId.Value)
            .Include(i => i.Event)
            .ThenInclude(e => e.CreatedByUser)
            .OrderByDescending(i => i.Event.StartDateTime)
            .Select(i => new MyInvitationDto
            {
                Id = i.Id,
                EventId = i.EventId,
                EventTitle = i.Event.Title,
                EventStartDateTime = i.Event.StartDateTime,
                EventEndDateTime = i.Event.EndDateTime,
                EventLocation = i.Event.Location,
                MeetingLink = i.Event.MeetingLink,
                InvitedByName = i.Event.CreatedByUser.FullName,
                RSVPStatus = i.RSVPStatus,
                InvitedAt = i.InvitedAt,
                RespondedAt = i.RespondedAt
            })
            .ToListAsync(cancellationToken);

        return Result<List<MyInvitationDto>>.Success(invitations);
    }
}
