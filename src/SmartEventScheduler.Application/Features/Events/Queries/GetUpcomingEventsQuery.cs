using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Events.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Events.Queries;

public record GetUpcomingEventsQuery(int Count = 10) : IRequest<Result<List<UpcomingEventDto>>>;

public class GetUpcomingEventsQueryHandler : IRequestHandler<GetUpcomingEventsQuery, Result<List<UpcomingEventDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public GetUpcomingEventsQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<List<UpcomingEventDto>>> Handle(GetUpcomingEventsQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<List<UpcomingEventDto>>.Failure("Not authenticated", 401);

        var now = DateTime.UtcNow;

        var events = await _context.Events
            .Where(e => e.StartDateTime >= now &&
                (e.CreatedByUserId == userId.Value ||
                 e.Invitations.Any(i => i.UserId == userId.Value && i.RSVPStatus != RSVPStatus.Declined)))
            .OrderBy(e => e.StartDateTime)
            .Take(request.Count)
            .Select(e => new UpcomingEventDto
            {
                Id = e.Id,
                Title = e.Title,
                Location = e.Location,
                StartDateTime = e.StartDateTime,
                EndDateTime = e.EndDateTime,
                Source = e.Source,
                MeetingLink = e.MeetingLink
            })
            .ToListAsync(cancellationToken);

        return Result<List<UpcomingEventDto>>.Success(events);
    }
}
