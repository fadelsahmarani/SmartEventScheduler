using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Events.DTOs;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Application.Features.Events.Queries;

public record GetEventByIdQuery(int Id) : IRequest<Result<EventDetailDto>>;

public class GetEventByIdQueryHandler : IRequestHandler<GetEventByIdQuery, Result<EventDetailDto>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public GetEventByIdQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<EventDetailDto>> Handle(GetEventByIdQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<EventDetailDto>.Failure("Not authenticated", 401);

        var evt = await _context.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Invitations)
            .ThenInclude(i => i.User)
            .FirstOrDefaultAsync(e => e.Id == request.Id &&
                (e.CreatedByUserId == userId.Value ||
                 e.Invitations.Any(i => i.UserId == userId.Value)), cancellationToken);

        if (evt == null)
            return Result<EventDetailDto>.Failure("Event not found", 404);

        return Result<EventDetailDto>.Success(new EventDetailDto
        {
            Id = evt.Id,
            Title = evt.Title,
            Description = evt.Description,
            Location = evt.Location,
            Latitude = evt.Latitude,
            Longitude = evt.Longitude,
            StartDateTime = evt.StartDateTime,
            EndDateTime = evt.EndDateTime,
            Source = evt.Source,
            ExternalId = evt.ExternalId,
            MeetingLink = evt.MeetingLink,
            CreatedByUserId = evt.CreatedByUserId,
            CreatedByName = evt.CreatedByUser.FullName,
            CreatedAt = evt.CreatedAt,
            Invitations = evt.Invitations.Select(i => new InvitationDto
            {
                Id = i.Id,
                UserId = i.UserId,
                UserFullName = i.User.FullName,
                UserEmail = i.User.Email,
                RSVPStatus = i.RSVPStatus,
                InvitedAt = i.InvitedAt,
                RespondedAt = i.RespondedAt
            }).ToList()
        });
    }
}
