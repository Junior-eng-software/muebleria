namespace Muebleria.Infrastructure.Authentication;

/// <summary>
/// Stores the server-side record for an opaque refresh token.
/// </summary>
public sealed class RefreshToken
{
    /// <summary>
    /// Gets or sets the token record identifier.
    /// </summary>
    public Guid Id { get; set; }

    /// <summary>
    /// Gets or sets the owner user identifier.
    /// </summary>
    public string UserId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the SHA-256 hash of the opaque token.
    /// </summary>
    public string TokenHash { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the expiry instant in UTC.
    /// </summary>
    public DateTimeOffset ExpiresAtUtc { get; set; }

    /// <summary>
    /// Gets or sets the revocation instant in UTC, when revoked.
    /// </summary>
    public DateTimeOffset? RevokedAtUtc { get; set; }
}
