namespace Muebleria.Infrastructure.Identity;

/// <summary>
/// Holds the optional initial administrator credentials loaded only from a secure provider.
/// </summary>
public sealed class InitialAdminOptions
{
    /// <summary>
    /// Gets the configuration section name.
    /// </summary>
    public const string SectionName = "InitialAdmin";

    /// <summary>
    /// Gets or sets the initial administrator email address.
    /// </summary>
    public string Email { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the initial administrator password.
    /// </summary>
    public string Password { get; set; } = string.Empty;
}
