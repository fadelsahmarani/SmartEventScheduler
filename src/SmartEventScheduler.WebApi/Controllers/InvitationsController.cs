using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartEventScheduler.Application.Features.Invitations.Commands;
using SmartEventScheduler.Application.Features.Invitations.Queries;
using SmartEventScheduler.Domain.Enums;

namespace SmartEventScheduler.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InvitationsController : ControllerBase
{
    private readonly IMediator _mediator;

    public InvitationsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyInvitations()
    {
        var result = await _mediator.Send(new GetMyInvitationsQuery());
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(result.Data);
    }

    [HttpPut("{id}/rsvp")]
    public async Task<IActionResult> RespondToInvitation(int id, [FromBody] RSVPRequest request)
    {
        var result = await _mediator.Send(new RespondToInvitationCommand(id, request.Status));
        if (!result.IsSuccess)
            return StatusCode(result.StatusCode, new { error = result.Error });
        return Ok(new { success = true });
    }
}

public class RSVPRequest
{
    public RSVPStatus Status { get; set; }
}
