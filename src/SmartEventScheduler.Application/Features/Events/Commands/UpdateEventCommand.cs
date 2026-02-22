using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Events.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Events.Commands;

public record UpdateEventCommand(
    int Id,
    string Title,
    string? Description,
    string? Location,
    double? Latitude,
    double? Longitude,
    DateTime StartDateTime,
    DateTime EndDateTime,
    List<int>? InvitedUserIds
) : IRequest<Result<EventDetailDto>>;

public class UpdateEventCommandValidator : AbstractValidator<UpdateEventCommand>
{
    public UpdateEventCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Description).MaximumLength(2000);
        RuleFor(x => x.Location).MaximumLength(500);
        RuleFor(x => x.StartDateTime).NotEmpty();
        RuleFor(x => x.EndDateTime).NotEmpty().GreaterThan(x => x.StartDateTime)
            .WithMessage("End date must be after start date");
    }
}

public class UpdateEventCommandHandler : IRequestHandler<UpdateEventCommand, Result<EventDetailDto>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public UpdateEventCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<EventDetailDto>> Handle(UpdateEventCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<EventDetailDto>.Failure("Not authenticated", 401);

        var evt = await _context.Events
            .Include(e => e.Invitations)
            .FirstOrDefaultAsync(e => e.Id == request.Id, cancellationToken);

        if (evt == null)
            return Result<EventDetailDto>.Failure("Event not found", 404);

        if (evt.CreatedByUserId != userId.Value)
            return Result<EventDetailDto>.Failure("You can only edit your own events", 403);

        evt.Title = request.Title;
        evt.Description = request.Description;
        evt.Location = request.Location;
        evt.Latitude = request.Latitude;
        evt.Longitude = request.Longitude;
        evt.StartDateTime = request.StartDateTime;
        evt.EndDateTime = request.EndDateTime;

        // Update invitations
        if (request.InvitedUserIds != null)
        {
            var existingUserIds = evt.Invitations.Select(i => i.UserId).ToHashSet();
            var newUserIds = request.InvitedUserIds.Distinct().ToHashSet();

            // Remove invitations for users no longer invited
            var toRemove = evt.Invitations.Where(i => !newUserIds.Contains(i.UserId)).ToList();
            foreach (var inv in toRemove)
                _context.Invitations.Remove(inv);

            // Add new invitations
            foreach (var invUserId in newUserIds.Where(id => !existingUserIds.Contains(id)))
            {
                evt.Invitations.Add(new Invitation
                {
                    UserId = invUserId,
                    RSVPStatus = RSVPStatus.Upcoming
                });
            }
        }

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
        });
    }
}
