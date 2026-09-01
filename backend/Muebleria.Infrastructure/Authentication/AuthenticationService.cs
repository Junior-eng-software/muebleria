using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Muebleria.Application.Authentication;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Infrastructure.Authentication;

internal sealed class AuthenticationService(
    UserManager<ApplicationUser> userManager,
    MuebleriaDbContext dbContext,
    JwtTokenGenerator jwtTokenGenerator,
    IOptions<JwtOptions> jwtOptions) : IAuthenticationService
{
    public async Task<AuthenticationSession?> LoginAsync(
        string email,
        string password,
        CancellationToken cancellationToken)
    {
        var user = await userManager.FindByEmailAsync(email);

        return user is not null && await userManager.CheckPasswordAsync(user, password)
            ? await CreateSessionAsync(user, cancellationToken)
            : null;
    }

    public async Task<AuthenticationSession?> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var tokenHash = Hash(refreshToken);
        var persistedToken = await dbContext.RefreshTokens
            .SingleOrDefaultAsync(token => token.TokenHash == tokenHash, cancellationToken);

        if (persistedToken is null || persistedToken.RevokedAtUtc is not null || persistedToken.ExpiresAtUtc <= DateTimeOffset.UtcNow)
        {
            return null;
        }

        var user = await userManager.FindByIdAsync(persistedToken.UserId);

        if (user is null)
        {
            return null;
        }

        persistedToken.RevokedAtUtc = DateTimeOffset.UtcNow;
        var session = await CreateSessionAsync(user, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        return session;
    }

    public async Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var tokenHash = Hash(refreshToken);
        var persistedToken = await dbContext.RefreshTokens
            .SingleOrDefaultAsync(token => token.TokenHash == tokenHash, cancellationToken);

        if (persistedToken is null || persistedToken.RevokedAtUtc is not null)
        {
            return;
        }

        persistedToken.RevokedAtUtc = DateTimeOffset.UtcNow;
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private async Task<AuthenticationSession> CreateSessionAsync(ApplicationUser user, CancellationToken cancellationToken)
    {
        var roles = await userManager.GetRolesAsync(user);
        var email = user.Email ?? throw new InvalidOperationException("Authenticated users must have an email address.");
        var accessToken = jwtTokenGenerator.Create(user.Id, email, roles);
        var refreshTokenValue = Convert.ToHexString(RandomNumberGenerator.GetBytes(64));
        var refreshTokenExpiresAtUtc = DateTimeOffset.UtcNow.AddDays(jwtOptions.Value.RefreshTokenDays);

        dbContext.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = Hash(refreshTokenValue),
            ExpiresAtUtc = refreshTokenExpiresAtUtc,
        });
        await dbContext.SaveChangesAsync(cancellationToken);

        return new AuthenticationSession(
            user.Id,
            email,
            roles.ToArray(),
            accessToken.Value,
            accessToken.ExpiresAtUtc,
            refreshTokenValue,
            refreshTokenExpiresAtUtc);
    }

    private static string Hash(string value)
    {
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    }
}
