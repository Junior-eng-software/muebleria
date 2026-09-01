namespace Muebleria.Application.Authentication;

/// <summary>
/// Represents the server-generated credentials and identity information for one session.
/// </summary>
/// <param name="UserId">The authenticated user identifier.</param>
/// <param name="Email">The authenticated user email address.</param>
/// <param name="Roles">The roles granted to the user.</param>
/// <param name="AccessToken">The short-lived JWT access token.</param>
/// <param name="AccessTokenExpiresAtUtc">The access-token expiration instant.</param>
/// <param name="RefreshToken">The opaque refresh token.</param>
/// <param name="RefreshTokenExpiresAtUtc">The refresh-token expiration instant.</param>
public sealed record AuthenticationSession(
    string UserId,
    string Email,
    IReadOnlyCollection<string> Roles,
    string AccessToken,
    DateTimeOffset AccessTokenExpiresAtUtc,
    string RefreshToken,
    DateTimeOffset RefreshTokenExpiresAtUtc);
