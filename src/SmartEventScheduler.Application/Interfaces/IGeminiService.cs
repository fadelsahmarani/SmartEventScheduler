using System.Text.Json;

namespace SmartEventScheduler.Application.Interfaces;

public interface IGeminiService
{
    Task<string> ChatAsync(string systemPrompt, List<ChatMessageDto> history, string userMessage, CancellationToken ct = default);
    Task<string> ChatWithToolsAsync(
        string systemPrompt,
        List<ChatMessageDto> history,
        string userMessage,
        object toolDeclarations,
        Func<string, JsonElement, CancellationToken, Task<object>> toolExecutor,
        CancellationToken ct = default);
}

public class ChatMessageDto
{
    public string Role { get; set; } = "";
    public string Content { get; set; } = "";
}
