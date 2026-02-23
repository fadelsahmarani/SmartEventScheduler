using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Users.DTOs;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Application.Features.Users.Queries;

public record SearchUsersQuery(string? Query) : IRequest<Result<List<UserSearchDto>>>;

public class SearchUsersQueryHandler : IRequestHandler<SearchUsersQuery, Result<List<UserSearchDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public SearchUsersQueryHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<List<UserSearchDto>>> Handle(SearchUsersQuery request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null)
            return Result<List<UserSearchDto>>.Failure("Not authenticated", 401);

        var query = _context.Users
            .Where(u => u.IsActive && u.Id != userId.Value);

        if (!string.IsNullOrWhiteSpace(request.Query))
        {
            var q = request.Query.ToLower();
            query = query.Where(u =>
                u.FullName.ToLower().Contains(q) ||
                u.Email.ToLower().Contains(q));
        }

        var users = await query
            .OrderBy(u => u.FullName)
            .Take(20)
            .Select(u => new UserSearchDto
            {
                Id = u.Id,
                FullName = u.FullName,
                Email = u.Email
            })
            .ToListAsync(cancellationToken);

        return Result<List<UserSearchDto>>.Success(users);
    }
}
