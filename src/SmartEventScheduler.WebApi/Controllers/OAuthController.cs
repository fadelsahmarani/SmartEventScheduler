using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SmartEventScheduler.WebApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OAuthController : ControllerBase
{
    private readonly IConfiguration _configuration;
    private readonly IHttpClientFactory _httpClientFactory;

    public OAuthController(IConfiguration configuration, IHttpClientFactory httpClientFactory)
    {
        _configuration = configuration;
        _httpClientFactory = httpClientFactory;
    }

    [HttpGet("google/url")]
    public IActionResult GetGoogleAuthUrl()
    {
        var clientId = _configuration["GoogleCalendar:ClientId"];
        if (string.IsNullOrEmpty(clientId))
            return BadRequest(new { error = "Google Calendar client ID not configured" });

        var redirectUri = $"{Request.Scheme}://{Request.Host}/api/oauth/google/callback";
        var scope = "https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events";
        var url = $"https://accounts.google.com/o/oauth2/v2/auth?client_id={clientId}&redirect_uri={Uri.EscapeDataString(redirectUri)}&response_type=code&scope={Uri.EscapeDataString(scope)}&access_type=offline&prompt=consent";

        return Ok(new { url });
    }

    [HttpGet("google/callback")]
    [AllowAnonymous]
    public async Task<IActionResult> GoogleCallback([FromQuery] string code, [FromQuery] string? error)
    {
        var frontendUrl = _configuration["Cors:AllowedOrigins:0"] ?? "http://localhost:4200";

        if (!string.IsNullOrEmpty(error))
            return Redirect($"{frontendUrl}/admin/sync?error=" + Uri.EscapeDataString(error));

        var clientId = _configuration["GoogleCalendar:ClientId"];
        var clientSecret = _configuration["GoogleCalendar:ClientSecret"];
        var redirectUri = $"{Request.Scheme}://{Request.Host}/api/oauth/google/callback";

        var client = _httpClientFactory.CreateClient();
        var tokenResponse = await client.PostAsync("https://oauth2.googleapis.com/token",
            new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["code"] = code,
                ["client_id"] = clientId!,
                ["client_secret"] = clientSecret!,
                ["redirect_uri"] = redirectUri,
                ["grant_type"] = "authorization_code"
            }));

        var json = await tokenResponse.Content.ReadAsStringAsync();
        if (!tokenResponse.IsSuccessStatusCode)
            return Redirect($"{frontendUrl}/admin/sync?error=token_exchange_failed");

        using var doc = JsonDocument.Parse(json);
        var accessToken = doc.RootElement.GetProperty("access_token").GetString();
        var refreshToken = doc.RootElement.TryGetProperty("refresh_token", out var rt) ? rt.GetString() : null;
        var expiresIn = doc.RootElement.TryGetProperty("expires_in", out var ei) ? ei.GetInt32() : 3600;

        // Redirect to frontend with tokens as fragment (not query params for security)
        var fragment = $"access_token={accessToken}&refresh_token={refreshToken ?? ""}&expires_in={expiresIn}&provider=Google";
        return Redirect($"{frontendUrl}/admin/sync?oauth_success=true#{fragment}");
    }

    // ─── Microsoft Teams / Azure AD OAuth ───

    [HttpGet("teams/url")]
    public IActionResult GetTeamsAuthUrl()
    {
        var clientId = _configuration["MicrosoftGraph:ClientId"];
        var tenantId = _configuration["MicrosoftGraph:TenantId"];
        if (string.IsNullOrEmpty(clientId) || string.IsNullOrEmpty(tenantId))
            return BadRequest(new { error = "Microsoft Graph client ID or tenant ID not configured" });

        var redirectUri = $"{Request.Scheme}://{Request.Host}/api/oauth/teams/callback";
        var scope = "openid offline_access Calendars.Read Calendars.ReadWrite OnlineMeetings.ReadWrite User.Read";
        var url = $"https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id={clientId}&response_type=code&redirect_uri={Uri.EscapeDataString(redirectUri)}&scope={Uri.EscapeDataString(scope)}&response_mode=query";

        return Ok(new { url });
    }

    [HttpGet("teams/callback")]
    [AllowAnonymous]
    public async Task<IActionResult> TeamsCallback([FromQuery] string? code, [FromQuery] string? error, [FromQuery] string? error_description)
    {
        var frontendUrl = _configuration["Cors:AllowedOrigins:0"] ?? "http://localhost:4200";

        if (!string.IsNullOrEmpty(error))
            return Redirect($"{frontendUrl}/admin/sync?error=" + Uri.EscapeDataString(error_description ?? error));

        var clientId = _configuration["MicrosoftGraph:ClientId"];
        var clientSecret = _configuration["MicrosoftGraph:ClientSecret"];
        var tenantId = _configuration["MicrosoftGraph:TenantId"];
        var redirectUri = $"{Request.Scheme}://{Request.Host}/api/oauth/teams/callback";

        var client = _httpClientFactory.CreateClient();
        var tokenResponse = await client.PostAsync(
            $"https://login.microsoftonline.com/common/oauth2/v2.0/token",
            new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = clientId!,
                ["client_secret"] = clientSecret!,
                ["code"] = code!,
                ["redirect_uri"] = redirectUri,
                ["grant_type"] = "authorization_code",
                ["scope"] = "openid offline_access Calendars.Read Calendars.ReadWrite OnlineMeetings.ReadWrite User.Read"
            }));

        var json = await tokenResponse.Content.ReadAsStringAsync();
        if (!tokenResponse.IsSuccessStatusCode)
            return Redirect($"{frontendUrl}/admin/sync?error=teams_token_exchange_failed");

        using var doc = JsonDocument.Parse(json);
        var accessToken = doc.RootElement.GetProperty("access_token").GetString();
        var refreshToken = doc.RootElement.TryGetProperty("refresh_token", out var rt) ? rt.GetString() : null;
        var expiresIn = doc.RootElement.TryGetProperty("expires_in", out var ei) ? ei.GetInt32() : 3600;

        var fragment = $"access_token={accessToken}&refresh_token={refreshToken ?? ""}&expires_in={expiresIn}&provider=Teams";
        return Redirect($"{frontendUrl}/admin/sync?oauth_success=true#{fragment}");
    }
}
