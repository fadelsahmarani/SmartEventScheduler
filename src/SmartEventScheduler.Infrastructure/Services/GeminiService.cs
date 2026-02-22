using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.Infrastructure.Services;

public class GeminiService : IGeminiService
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<GeminiService> _logger;
    private readonly string _apiKey;
    private readonly string _model;

    private const int MaxRetries = 3;
    private static readonly int[] RetryDelaysMs = [2000, 5000, 10000];

    public GeminiService(
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        ILogger<GeminiService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _apiKey = configuration["Gemini:ApiKey"] ?? "";
        _model = configuration["Gemini:ChatModel"] ?? "gemini-2.0-flash";
    }

    public async Task<string> ChatAsync(string systemPrompt, List<ChatMessageDto> history, string userMessage, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            return "I'm sorry, the AI service is not configured.";

        try
        {
            var client = _httpClientFactory.CreateClient();
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/{_model}:generateContent?key={_apiKey}";

            var contents = new List<object>();
            foreach (var msg in history)
            {
                contents.Add(new
                {
                    role = msg.Role == "user" ? "user" : "model",
                    parts = new[] { new { text = msg.Content } }
                });
            }
            contents.Add(new
            {
                role = "user",
                parts = new[] { new { text = userMessage } }
            });

            var requestBody = new
            {
                system_instruction = new
                {
                    parts = new[] { new { text = systemPrompt } }
                },
                contents
            };

            var response = await SendWithRetryAsync(client, url, requestBody, ct);

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync(ct);
                _logger.LogError("Chat API error {StatusCode}: {Body}", response.StatusCode, errorBody);
                return "I'm sorry, I encountered an error. Please try again.";
            }

            var json = await response.Content.ReadAsStringAsync(ct);
            using var doc = JsonDocument.Parse(json);

            var text = doc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text")
                .GetString();

            return text ?? "I'm sorry, I couldn't generate a response.";
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Chat API error");
            return "I'm sorry, I encountered an error. Please try again.";
        }
    }

    public async Task<string> ChatWithToolsAsync(
        string systemPrompt,
        List<ChatMessageDto> history,
        string userMessage,
        object toolDeclarations,
        Func<string, JsonElement, CancellationToken, Task<object>> toolExecutor,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            return "I'm sorry, the AI service is not configured.";

        try
        {
            var client = _httpClientFactory.CreateClient();
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/{_model}:generateContent?key={_apiKey}";

            var toolsNode = JsonSerializer.SerializeToNode(toolDeclarations);

            var contents = new JsonArray();
            foreach (var msg in history)
            {
                contents.Add(new JsonObject
                {
                    ["role"] = msg.Role == "user" ? "user" : "model",
                    ["parts"] = new JsonArray { new JsonObject { ["text"] = msg.Content } }
                });
            }
            contents.Add(new JsonObject
            {
                ["role"] = "user",
                ["parts"] = new JsonArray { new JsonObject { ["text"] = userMessage } }
            });

            for (var round = 0; round < 5; round++)
            {
                var requestNode = new JsonObject
                {
                    ["system_instruction"] = new JsonObject
                    {
                        ["parts"] = new JsonArray { new JsonObject { ["text"] = systemPrompt } }
                    },
                    ["tools"] = toolsNode!.DeepClone(),
                    ["contents"] = contents.DeepClone()
                };

                var response = await RetryOnRateLimitAsync(() =>
                {
                    var content = new StringContent(requestNode.ToJsonString(), Encoding.UTF8, "application/json");
                    return client.PostAsync(url, content, ct);
                }, ct);

                if (!response.IsSuccessStatusCode)
                {
                    var errorBody = await response.Content.ReadAsStringAsync(ct);
                    _logger.LogError("ChatWithTools API error {StatusCode}: {Body}", response.StatusCode, errorBody);
                    return "I'm sorry, I encountered an error. Please try again.";
                }

                var json = await response.Content.ReadAsStringAsync(ct);
                using var doc = JsonDocument.Parse(json);

                var candidate = doc.RootElement.GetProperty("candidates")[0];
                var contentEl = candidate.GetProperty("content");
                var parts = contentEl.GetProperty("parts");

                var functionCalls = new List<(string Name, JsonElement Args)>();
                foreach (var part in parts.EnumerateArray())
                {
                    if (part.TryGetProperty("functionCall", out var fc))
                    {
                        functionCalls.Add((fc.GetProperty("name").GetString()!, fc.GetProperty("args")));
                    }
                }

                if (functionCalls.Count > 0)
                {
                    contents.Add(JsonNode.Parse(contentEl.GetRawText())!);

                    var responseParts = new JsonArray();
                    foreach (var (name, args) in functionCalls)
                    {
                        _logger.LogInformation("Chronos called tool: {ToolName} args: {Args}", name, args.GetRawText());
                        var result = await toolExecutor(name, args, ct);
                        responseParts.Add(new JsonObject
                        {
                            ["functionResponse"] = new JsonObject
                            {
                                ["name"] = name,
                                ["response"] = JsonSerializer.SerializeToNode(result)
                            }
                        });
                    }

                    contents.Add(new JsonObject
                    {
                        ["role"] = "function",
                        ["parts"] = responseParts
                    });

                    continue;
                }

                foreach (var part in parts.EnumerateArray())
                {
                    if (part.TryGetProperty("text", out var textEl))
                    {
                        return textEl.GetString() ?? "I couldn't generate a response.";
                    }
                }

                return "I received an unexpected response format.";
            }

            return "I'm sorry, I took too many steps processing your request. Please try again.";
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ChatWithTools API error");
            return "I'm sorry, I encountered an error. Please try again.";
        }
    }

    private async Task<HttpResponseMessage> SendWithRetryAsync(
        HttpClient client, string url, object requestBody, CancellationToken ct)
    {
        return await RetryOnRateLimitAsync(() => client.PostAsJsonAsync(url, requestBody, ct), ct);
    }

    private async Task<HttpResponseMessage> RetryOnRateLimitAsync(
        Func<Task<HttpResponseMessage>> sendFunc, CancellationToken ct)
    {
        HttpResponseMessage? response = null;

        for (var attempt = 0; attempt <= MaxRetries; attempt++)
        {
            response = await sendFunc();

            if (response.StatusCode != HttpStatusCode.TooManyRequests)
                return response;

            if (attempt == MaxRetries)
                break;

            var delay = RetryDelaysMs[attempt];
            if (response.Headers.RetryAfter?.Delta is { } retryAfter)
            {
                delay = (int)retryAfter.TotalMilliseconds;
            }

            _logger.LogWarning(
                "Gemini API rate limited (429). Retry {Attempt}/{MaxRetries} after {Delay}ms",
                attempt + 1, MaxRetries, delay);

            await Task.Delay(delay, ct);
        }

        return response!;
    }
}
