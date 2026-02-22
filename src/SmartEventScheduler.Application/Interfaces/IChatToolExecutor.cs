using System.Text.Json;

namespace SmartEventScheduler.Application.Interfaces;

public interface IChatToolExecutor
{
    object GetToolDeclarations();
    Task<object> ExecuteAsync(string toolName, JsonElement args, CancellationToken ct = default);
}
