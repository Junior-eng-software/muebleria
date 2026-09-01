using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Infrastructure.Authentication;

internal sealed class JwtTokenGenerator(IOptions<JwtOptions> options)
{
    internal IssuedAccessToken Create(string userId, string email, IEnumerable<string> roles)
    {
        var jwt = options.Value;
        var expiresAtUtc = DateTimeOffset.UtcNow.AddMinutes(jwt.AccessTokenMinutes);
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, userId),
            new(ClaimTypes.Email, email),
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Issuer = jwt.Issuer,
            Audience = jwt.Audience,
            Expires = expiresAtUtc.UtcDateTime,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.SigningKey)),
                SecurityAlgorithms.HmacSha256),
        };

        var handler = new JwtSecurityTokenHandler();
        return new IssuedAccessToken(handler.WriteToken(handler.CreateToken(descriptor)), expiresAtUtc);
    }
}

internal sealed record IssuedAccessToken(string Value, DateTimeOffset ExpiresAtUtc);
