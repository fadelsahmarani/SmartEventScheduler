using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartEventScheduler.Application.Interfaces;

namespace SmartEventScheduler.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class McpController : ControllerBase
{
    private readonly IChatToolExecutor _chatToolExecutor;

    public McpController(IChatToolExecutor chatToolExecutor)
    {
        _chatToolExecutor = chatToolExecutor;
    }

    [HttpGet("tools")]
    public IActionResult GetTools()
    {
        return Ok(_chatToolExecutor.GetToolDeclarations());
    }

    [HttpPost("tools/execute")]
    public async Task<IActionResult> ExecuteTool([FromBody] ExecuteToolRequest request)
    {
        var argsElement = JsonSerializer.Deserialize<JsonElement>(
            JsonSerializer.Serialize(request.Args));

        var result = await _chatToolExecutor.ExecuteAsync(request.ToolName, argsElement);
        return Ok(result);
    }
}

public class ExecuteToolRequest
{
    public string ToolName { get; set; } = default!;
    public object Args { get; set; } = default!;
}
