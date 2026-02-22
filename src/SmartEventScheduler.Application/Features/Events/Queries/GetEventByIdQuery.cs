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

    public GetEventByIdQueryHandler(ISmartEventSchedulerDbContext context)
    {
        _context = context;
    }

    public async Task<Result<EventDetailDto>> Handle(GetEventByIdQuery request, CancellationToken cancellationToken)
    {
        var evt = await _context.Events
            .Include(e => e.CreatedByUser)
            .Include(e => e.Invitations)
            .ThenInclude(i => i.User)
            .FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken);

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
