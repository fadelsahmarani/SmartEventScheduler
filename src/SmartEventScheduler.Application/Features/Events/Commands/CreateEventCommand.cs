using FluentValidation;
using MediatR;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Events.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Events.Commands;

public record CreateEventCommand(
    string Title,
    string? Description,
    string? Location,
    double? Latitude,
    double? Longitude,
    DateTime StartDateTime,
    DateTime EndDateTime,
    List<int>? InvitedUserIds
) : IRequest<Result<EventDetailDto>>;

public class CreateEventCommandValidator : AbstractValidator<CreateEventCommand>
{
    public CreateEventCommandValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).MaximumLength(2000);
        RuleFor(x => x.Location).MaximumLength(500);
        RuleFor(x => x.StartDateTime).NotEmpty();
        RuleFor(x => x.EndDateTime).NotEmpty().GreaterThan(x => x.StartDateTime)
            .WithMessage("End date must be after start date");
    }
}

public class CreateEventCommandHandler : IRequestHandler<CreateEventCommand, Result<EventDetailDto>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public CreateEventCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<EventDetailDto>> Handle(CreateEventCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<EventDetailDto>.Failure("Not authenticated", 401);

        var evt = new Event
        {
            Title = request.Title,
            Description = request.Description,
            Location = request.Location,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            StartDateTime = request.StartDateTime,
            EndDateTime = request.EndDateTime,
            Source = EventSource.Local,
            CreatedByUserId = userId.Value
        };

        if (request.InvitedUserIds?.Any() == true)
        {
            foreach (var invitedUserId in request.InvitedUserIds.Distinct())
            {
                evt.Invitations.Add(new Invitation
                {
                    UserId = invitedUserId,
                    RSVPStatus = RSVPStatus.Upcoming
                });
            }
        }

        _context.Events.Add(evt);
        await _context.SaveChangesAsync(cancellationToken);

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
            CreatedByUserId = evt.CreatedByUserId,
            CreatedAt = evt.CreatedAt
        }, 201);
    }
}
