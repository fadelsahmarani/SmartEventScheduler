namespace SmartEventScheduler.Application.Features.Chat.DTOs;

public class ChatSessionDto
{
    public Guid Id { get; set; }
    public DateTime StartedAt { get; set; }
}

public class ChatMessageResponseDto
{
    public int Id { get; set; }
    public string Role { get; set; } = "";
    public string Content { get; set; } = "";
    public DateTime SentAt { get; set; }
}

public class SendMessageResponseDto
{
    public ChatMessageResponseDto UserMessage { get; set; } = default!;
    public ChatMessageResponseDto AssistantMessage { get; set; } = default!;
}
