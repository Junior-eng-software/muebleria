using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Muebleria.Infrastructure.Identity;

internal static class IdentitySeeder
{
    internal static async Task<bool> SeedInitialIdentityAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var initialAdmin = scope.ServiceProvider.GetRequiredService<IOptions<InitialAdminOptions>>().Value;
        var changed = false;

        if (!await roleManager.RoleExistsAsync(IdentityRoles.Admin))
        {
            var roleResult = await roleManager.CreateAsync(new IdentityRole(IdentityRoles.Admin));

            if (!roleResult.Succeeded)
            {
                var errors = string.Join(", ", roleResult.Errors.Select(error => error.Description));
                throw new InvalidOperationException($"Unable to create the {IdentityRoles.Admin} role: {errors}");
            }

            changed = true;
        }

        var hasEmail = !string.IsNullOrWhiteSpace(initialAdmin.Email);
        var hasPassword = !string.IsNullOrWhiteSpace(initialAdmin.Password);

        if (!hasEmail && !hasPassword)
        {
            return changed;
        }

        if (!hasEmail || !hasPassword)
        {
            throw new InvalidOperationException("Initial administrator configuration must supply both email and password.");
        }

        var user = await userManager.FindByEmailAsync(initialAdmin.Email);

        if (user is null)
        {
            user = new ApplicationUser
            {
                UserName = initialAdmin.Email,
                Email = initialAdmin.Email,
                EmailConfirmed = true,
            };

            var userResult = await userManager.CreateAsync(user, initialAdmin.Password);

            if (!userResult.Succeeded)
            {
                var errors = string.Join(", ", userResult.Errors.Select(error => error.Description));
                throw new InvalidOperationException($"Unable to create the initial administrator: {errors}");
            }

            changed = true;
        }

        if (!await userManager.IsInRoleAsync(user, IdentityRoles.Admin))
        {
            var roleAssignment = await userManager.AddToRoleAsync(user, IdentityRoles.Admin);

            if (!roleAssignment.Succeeded)
            {
                var errors = string.Join(", ", roleAssignment.Errors.Select(error => error.Description));
                throw new InvalidOperationException($"Unable to assign the {IdentityRoles.Admin} role: {errors}");
            }

            changed = true;
        }

        return changed;
    }
}
