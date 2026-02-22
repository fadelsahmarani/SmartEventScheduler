using MediatR;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Chat.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;

namespace SmartEventScheduler.Application.Features.Chat.Commands;

public record CreateChatSessionCommand() : IRequest<Result<ChatSessionDto>>;

public class CreateChatSessionCommandHandler : IRequestHandler<CreateChatSessionCommand, Result<ChatSessionDto>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public CreateChatSessionCommandHandler(ISmartEventSchedulerDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Result<ChatSessionDto>> Handle(CreateChatSessionCommand request, CancellationToken cancellationToken)
    {
        var session = new ChatSession
        {
            UserId = _currentUserService.UserId
        };

        _context.ChatSessions.Add(session);
        await _context.SaveChangesAsync(cancellationToken);

        return Result<ChatSessionDto>.Success(new ChatSessionDto
        {
            Id = session.Id,
            StartedAt = session.StartedAt
        }, 201);
    }
}
