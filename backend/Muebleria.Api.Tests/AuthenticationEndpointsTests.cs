using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Muebleria.Infrastructure.Identity;

namespace Muebleria.Api.Tests;

/// <summary>
/// Verifies the public authentication flow against the configured local integration database.
/// </summary>
public sealed class AuthenticationEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> factory;

    /// <summary>
    /// Initializes the integration-test fixture.
    /// </summary>
    /// <param name="factory">The in-memory host factory.</param>
    public AuthenticationEndpointsTests(WebApplicationFactory<Program> factory)
    {
        this.factory = factory;
    }

    /// <summary>
    /// Ensures invalid credentials are rejected while a valid administrator session reaches the protected endpoint.
    /// </summary>
    [Fact]
    public async Task Login_and_protected_endpoint_follow_the_expected_authorization_flow()
    {
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var email = $"integration-{Guid.NewGuid():N}@example.test";
        const string password = "Integration!2026";
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };

        var created = await userManager.CreateAsync(user, password);
        Assert.True(created.Succeeded, string.Join(", ", created.Errors.Select(error => error.Description)));
        var roleAssigned = await userManager.AddToRoleAsync(user, IdentityRoles.Admin);
        Assert.True(roleAssigned.Succeeded, string.Join(", ", roleAssigned.Errors.Select(error => error.Description)));

        try
        {
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            var invalidLogin = await client.PostAsJsonAsync(
                "/api/v1/auth/login",
                new { email, password = "invalid" });
            Assert.Equal(HttpStatusCode.Unauthorized, invalidLogin.StatusCode);

            var validLogin = await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password });
            Assert.Equal(HttpStatusCode.OK, validLogin.StatusCode);
            Assert.Contains("muebleria_access", validLogin.Headers.GetValues("Set-Cookie").First());

            var me = await client.GetAsync("/api/v1/auth/me");
            Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        }
        finally
        {
            var removed = await userManager.DeleteAsync(user);
            Assert.True(removed.Succeeded, string.Join(", ", removed.Errors.Select(error => error.Description)));
        }
    }
}
