using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartEventScheduler.Application.Features.Sync.Commands;
using SmartEventScheduler.Application.Features.Sync.Queries;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SyncController : ControllerBase
{
    private readonly IMediator _mediator;

    public SyncController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpPost("connect")]
    public async Task<IActionResult> ConnectProvider([FromBody] ConnectProviderCommand command)
    {
        var result = await _mediator.Send(command);
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(new { success = true });
    }

    [HttpDelete("disconnect/{provider}")]
    public async Task<IActionResult> DisconnectProvider(ConnectionProvider provider)
    {
        var result = await _mediator.Send(new DisconnectProviderCommand(provider));
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(new { success = true });
    }

    [HttpPost("trigger/{provider}")]
    public async Task<IActionResult> TriggerSync(ConnectionProvider provider)
    {
        var result = await _mediator.Send(new SyncCalendarCommand(provider));
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(new { syncedCount = result.Data });
    }

    [HttpGet("status")]
    public async Task<IActionResult> GetConnectionStatus()
    {
        var result = await _mediator.Send(new GetConnectionStatusQuery());
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(result.Data);
    }
}
