namespace SmartEventScheduler.Application.Interfaces;

public record TokenRefreshResult(string AccessToken, int ExpiresIn);

public interface ITokenRefreshService
{
    Task<TokenRefreshResult?> RefreshGoogleTokenAsync(string refreshToken, CancellationToken ct = default);
}
