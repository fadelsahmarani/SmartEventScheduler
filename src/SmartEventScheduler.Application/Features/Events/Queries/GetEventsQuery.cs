using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Events.DTOs;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Application.Features.Events.Queries;

public record GetEventsQuery(
    int Page = 1,
    int PageSize = 10,
    string? Search = null,
    DateTime? FromDate = null,
    DateTime? ToDate = null
) : IRequest<Result<PagedResult<EventListItemDto>>>;

public class GetEventsQueryHandler : IRequestHandler<GetEventsQuery, Result<PagedResult<EventListItemDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public GetEventsQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<PagedResult<EventListItemDto>>> Handle(GetEventsQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<PagedResult<EventListItemDto>>.Failure("Not authenticated", 401);

        var query = _context.Events
            .Where(e => e.CreatedByUserId == userId.Value ||
                        e.Invitations.Any(i => i.UserId == userId.Value));

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.ToLower();
            query = query.Where(e =>
                e.Title.ToLower().Contains(search) ||
                (e.Description != null && e.Description.ToLower().Contains(search)) ||
                (e.Location != null && e.Location.ToLower().Contains(search)));
        }

        if (request.FromDate.HasValue)
            query = query.Where(e => e.StartDateTime >= request.FromDate.Value);

        if (request.ToDate.HasValue)
            query = query.Where(e => e.EndDateTime <= request.ToDate.Value);

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(e => e.StartDateTime)
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .Select(e => new EventListItemDto
            {
                Id = e.Id,
                Title = e.Title,
                Location = e.Location,
                StartDateTime = e.StartDateTime,
                EndDateTime = e.EndDateTime,
                Source = e.Source,
                MeetingLink = e.MeetingLink,
                CreatedByName = e.CreatedByUser.FullName,
                InvitationCount = e.Invitations.Count
            })
            .ToListAsync(cancellationToken);

        return Result<PagedResult<EventListItemDto>>.Success(new PagedResult<EventListItemDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = request.Page,
            PageSize = request.PageSize
        });
    }
}
