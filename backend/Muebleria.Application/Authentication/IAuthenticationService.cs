namespace Muebleria.Application.Authentication;

/// <summary>
/// Coordinates authentication sessions without exposing persistence details to the API.
/// </summary>
public interface IAuthenticationService
{
    /// <summary>
    /// Validates credentials and creates a new authentication session.
    /// </summary>
    /// <param name="email">The account email address.</param>
    /// <param name="password">The account password.</param>
    /// <param name="cancellationToken">The cancellation token for the operation.</param>
    /// <returns>The created session, or <see langword="null"/> when the credentials are invalid.</returns>
    Task<AuthenticationSession?> LoginAsync(string email, string password, CancellationToken cancellationToken);

    /// <summary>
    /// Rotates a valid refresh token and creates a new authentication session.
    /// </summary>
    /// <param name="refreshToken">The opaque refresh token received from the client cookie.</param>
    /// <param name="cancellationToken">The cancellation token for the operation.</param>
    /// <returns>The rotated session, or <see langword="null"/> when the token is invalid.</returns>
    Task<AuthenticationSession?> RefreshAsync(string refreshToken, CancellationToken cancellationToken);

    /// <summary>
    /// Revokes a refresh token when it exists.
    /// </summary>
    /// <param name="refreshToken">The opaque refresh token received from the client cookie.</param>
    /// <param name="cancellationToken">The cancellation token for the operation.</param>
    Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken cancellationToken);
}
