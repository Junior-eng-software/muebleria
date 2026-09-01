namespace Muebleria.Infrastructure.Identity;

/// <summary>
/// Defines authorization policy names exposed by the infrastructure authentication setup.
/// </summary>
public static class AuthorizationPolicies
{
    /// <summary>
    /// Gets the policy that requires an authenticated administrator.
    /// </summary>
    public const string AdminOnly = "AdminOnly";
}
