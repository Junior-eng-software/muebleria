using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Muebleria.Application.Authentication;
using Muebleria.Application.Categories;
using Muebleria.Application.Products;
using Muebleria.Infrastructure.Authentication;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Images;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Infrastructure;

/// <summary>
/// Provides service registrations for infrastructure concerns.
/// </summary>
public static class DependencyInjection
{
    /// <summary>
    /// Registers infrastructure services using the supplied application configuration.
    /// </summary>
    /// <param name="services">The service collection to extend.</param>
    /// <param name="configuration">The application configuration source.</param>
    /// <returns>The configured service collection.</returns>
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContext<MuebleriaDbContext>(options =>
        {
            var connectionString = configuration.GetConnectionString("MuebleriaDb")
                ?? throw new InvalidOperationException(
                    "The ConnectionStrings:MuebleriaDb setting is required to use persistence.");

            options.UseNpgsql(connectionString);
        });

        services
            .AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<MuebleriaDbContext>();

        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .Validate(options => !string.IsNullOrWhiteSpace(options.Issuer), "Jwt:Issuer is required.")
            .Validate(options => !string.IsNullOrWhiteSpace(options.Audience), "Jwt:Audience is required.")
            .Validate(options => options.SigningKey.Length >= 32, "Jwt:SigningKey must contain at least 32 characters.")
            .Validate(options => options.AccessTokenMinutes == 15, "Jwt:AccessTokenMinutes must be 15.")
            .Validate(options => options.RefreshTokenDays == 7, "Jwt:RefreshTokenDays must be 7.")
            .ValidateOnStart();
        services.AddOptions<InitialAdminOptions>()
            .Bind(configuration.GetSection(InitialAdminOptions.SectionName));
        services.AddScoped<IAuthenticationService, AuthenticationService>();
        services.AddScoped<ICategoryRepository, CategoryRepository>();
        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddOptions<CloudinaryOptions>()
            .Bind(configuration.GetSection(CloudinaryOptions.SectionName));
        services.AddScoped<IImageStorage, CloudinaryImageStorage>();
        services.AddSingleton<JwtTokenGenerator>();

        return services;
    }

    /// <summary>
    /// Initializes required Identity data without applying database migrations.
    /// </summary>
    /// <param name="services">The application service provider.</param>
    /// <returns>A task whose result is <see langword="true"/> when seeding creates or updates required Identity data.</returns>
    public static Task<bool> InitializeIdentityAsync(this IServiceProvider services)
    {
        return IdentitySeeder.SeedInitialIdentityAsync(services);
    }
}
