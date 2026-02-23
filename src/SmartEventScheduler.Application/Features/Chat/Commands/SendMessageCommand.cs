using MediatR;
using Microsoft.EntityFrameworkCore;
using SmartEventScheduler.Application.Common;
using SmartEventScheduler.Application.Features.Chat.DTOs;
using SmartEventScheduler.Application.Interfaces;
using SmartEventScheduler.Domain.Entities;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.Application.Features.Chat.Commands;

public record SendMessageCommand(Guid SessionId, string Message) : IRequest<Result<SendMessageResponseDto>>;

public class SendMessageCommandHandler : IRequestHandler<SendMessageCommand, Result<SendMessageResponseDto>>
{
    private readonly ISmartEventSchedulerDbContext _context;
    private readonly IGeminiService _geminiService;
    private readonly IChatToolExecutor _chatToolExecutor;

    private const string SystemPrompt = """
        You are Chronos, the AI scheduling assistant for SmartEventScheduler.
        Named after the Greek god of time, you help users manage their events and schedule.

        Your role:
        - Help users create, find, and manage events
        - Suggest optimal meeting times based on availability
        - Provide event details and scheduling information
        - Help with RSVP management and calendar organization

        IMPORTANT RULES:
        - ALWAYS use your tools to query the database before answering about specific events.
        - ONLY mention events that your tools return. NEVER invent event details.
        - If a tool returns no results, honestly tell the user there are no matching events.
        - When creating events, confirm the details with the user before using the add_event tool.

        FORMATTING:
        - When mentioning an event from the database, link it using: [**Event Title**](/events/{id})
        - Use **bold** for important info like dates and times.
        - Use bullet points for lists.
        - Keep responses concise and well-structured.
        - Format dates in a human-friendly way (e.g., "Monday, January 15 at 2:00 PM").
        - Be friendly, professional, and time-conscious.
        """;

    public SendMessageCommandHandler(
        ISmartEventSchedulerDbContext context,
        IGeminiService geminiService,
        IChatToolExecutor chatToolExecutor)
    {
        _context = context;
        _geminiService = geminiService;
        _chatToolExecutor = chatToolExecutor;
    }

    public async Task<Result<SendMessageResponseDto>> Handle(SendMessageCommand request, CancellationToken cancellationToken)
    {
        var session = await _context.ChatSessions
            .FirstOrDefaultAsync(s => s.Id == request.SessionId, cancellationToken);

        if (session == null)
            return Result<SendMessageResponseDto>.Failure("Chat session not found", 404);

        var history = await _context.ChatMessages
            .Where(m => m.ChatSessionId == request.SessionId)
            .OrderByDescending(m => m.SentAt)
            .Take(20)
            .OrderBy(m => m.SentAt)
            .Select(m => new ChatMessageDto
            {
                Role = m.Role == ChatRole.User ? "user" : "model",
                Content = m.Content
            })
            .ToListAsync(cancellationToken);

        var prompt = $"{SystemPrompt}\n\nCurrent date and time: {DateTime.Now:dddd, MMMM d, yyyy h:mm tt}";

        var aiResponse = await _geminiService.ChatWithToolsAsync(
            prompt,
            history,
            request.Message,
            _chatToolExecutor.GetToolDeclarations(),
            _chatToolExecutor.ExecuteAsync,
            cancellationToken);

        var userMsg = new ChatMessage
        {
            ChatSessionId = request.SessionId,
            Role = ChatRole.User,
            Content = request.Message
        };
        _context.ChatMessages.Add(userMsg);

        var assistantMsg = new ChatMessage
        {
            ChatSessionId = request.SessionId,
            Role = ChatRole.Assistant,
            Content = aiResponse
        };
        _context.ChatMessages.Add(assistantMsg);

        await _context.SaveChangesAsync(cancellationToken);

        return Result<SendMessageResponseDto>.Success(new SendMessageResponseDto
        {
            UserMessage = new ChatMessageResponseDto
            {
                Id = userMsg.Id,
                Role = "user",
                Content = userMsg.Content,
                SentAt = userMsg.SentAt
            },
            AssistantMessage = new ChatMessageResponseDto
            {
                Id = assistantMsg.Id,
                Role = "assistant",
                Content = assistantMsg.Content,
                SentAt = assistantMsg.SentAt
            }
        });
    }
}
