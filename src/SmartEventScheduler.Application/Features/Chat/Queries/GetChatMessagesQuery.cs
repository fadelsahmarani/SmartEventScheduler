using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Chat.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Chat.Queries;

public record GetChatMessagesQuery(Guid SessionId) : IRequest<Result<List<ChatMessageResponseDto>>>;

public class GetChatMessagesQueryHandler : IRequestHandler<GetChatMessagesQuery, Result<List<ChatMessageResponseDto>>>
{
    private readonly ISmartEventSchedulerDbContext _context;

    public GetChatMessagesQueryHandler(ISmartEventSchedulerDbContext context)
    {
        _context = context;
    }

    public async Task<Result<List<ChatMessageResponseDto>>> Handle(GetChatMessagesQuery request, CancellationToken cancellationToken)
    {
        var session = await _context.ChatSessions
            .FirstOrDefaultAsync(s => s.Id == request.SessionId, cancellationToken);

        if (session == null)
            return Result<List<ChatMessageResponseDto>>.Failure("Chat session not found", 404);

        var messages = await _context.ChatMessages
            .Where(m => m.ChatSessionId == request.SessionId)
            .OrderBy(m => m.SentAt)
            .Select(m => new ChatMessageResponseDto
            {
                Id = m.Id,
                Role = m.Role == ChatRole.User ? "user" : "assistant",
                Content = m.Content,
                SentAt = m.SentAt
            })
            .ToListAsync(cancellationToken);

        return Result<List<ChatMessageResponseDto>>.Success(messages);
    }
}
