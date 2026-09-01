using System.Security.Claims;
using Muebleria.Application.Authentication;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Api.Authentication;

internal static class AuthEndpoints
{
    internal const string LoginRateLimitPolicy = "auth-login";

    internal static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/auth");

        group.MapPost("/login", LoginAsync)
            .RequireRateLimiting(LoginRateLimitPolicy);
        group.MapPost("/refresh", RefreshAsync);
        group.MapPost("/logout", LogoutAsync);
        group.MapGet("/me", Me)
            .RequireAuthorization(AuthorizationPolicies.AdminOnly);
    }

    private static async Task<IResult> LoginAsync(
        LoginRequest request,
        HttpContext context,
        IAuthenticationService authenticationService,
        IHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return Results.BadRequest(new { error = "Email and password are required." });
        }

        var session = await authenticationService.LoginAsync(request.Email, request.Password, cancellationToken);

        return session is null
            ? Results.Unauthorized()
            : SetSessionCookies(context, environment, session);
    }

    private static async Task<IResult> RefreshAsync(
        HttpContext context,
        IAuthenticationService authenticationService,
        IHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        if (!context.Request.Cookies.TryGetValue(AuthCookieNames.RefreshToken, out var refreshToken))
        {
            return Results.Unauthorized();
        }

        var session = await authenticationService.RefreshAsync(refreshToken, cancellationToken);

        if (session is null)
        {
            DeleteSessionCookies(context, environment);
            return Results.Unauthorized();
        }

        return SetSessionCookies(context, environment, session);
    }

    private static async Task<IResult> LogoutAsync(
        HttpContext context,
        IAuthenticationService authenticationService,
        IHostEnvironment environment,
        CancellationToken cancellationToken)
    {
        if (context.Request.Cookies.TryGetValue(AuthCookieNames.RefreshToken, out var refreshToken))
        {
            await authenticationService.RevokeRefreshTokenAsync(refreshToken, cancellationToken);
        }

        DeleteSessionCookies(context, environment);
        return Results.NoContent();
    }

    private static IResult Me(ClaimsPrincipal user)
    {
        var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
        var email = user.FindFirstValue(ClaimTypes.Email);
        var roles = user.FindAll(ClaimTypes.Role).Select(claim => claim.Value).ToArray();
        return Results.Ok(new { userId, email, roles });
    }

    private static IResult SetSessionCookies(HttpContext context, IHostEnvironment environment, AuthenticationSession session)
    {
        context.Response.Cookies.Append(
            AuthCookieNames.AccessToken,
            session.AccessToken,
            CreateCookieOptions(environment, session.AccessTokenExpiresAtUtc, AuthCookieNames.AccessTokenPath));
        context.Response.Cookies.Append(
            AuthCookieNames.RefreshToken,
            session.RefreshToken,
            CreateCookieOptions(environment, session.RefreshTokenExpiresAtUtc, AuthCookieNames.RefreshTokenPath));
        return Results.Ok(new { userId = session.UserId, email = session.Email, roles = session.Roles });
    }

    private static void DeleteSessionCookies(HttpContext context, IHostEnvironment environment)
    {
        context.Response.Cookies.Delete(
            AuthCookieNames.AccessToken,
            CreateCookieOptions(environment, null, AuthCookieNames.AccessTokenPath));
        context.Response.Cookies.Delete(
            AuthCookieNames.RefreshToken,
            CreateCookieOptions(environment, null, AuthCookieNames.RefreshTokenPath));
    }

    private static CookieOptions CreateCookieOptions(
        IHostEnvironment environment,
        DateTimeOffset? expiresAtUtc,
        string path)
    {
        return new CookieOptions
        {
            HttpOnly = true,
            Secure = !environment.IsDevelopment(),
            SameSite = SameSiteMode.Strict,
            Expires = expiresAtUtc,
            Path = path,
        };
    }

    private sealed record LoginRequest(string Email, string Password);
}

internal static class AuthCookieNames
{
    internal const string AccessToken = "muebleria_access";
    internal const string RefreshToken = "muebleria_refresh";
    internal const string AccessTokenPath = "/";
    internal const string RefreshTokenPath = "/api/v1/auth";
}
