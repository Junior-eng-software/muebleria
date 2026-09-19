using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Muebleria.Application.Categories;
using Muebleria.Domain.Categories;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Api.Tests;

/// <summary>Verifies category persistence constraints and the protected administrative contract.</summary>
public sealed class CategoryEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Password = "Integration!2026";
    private readonly WebApplicationFactory<Program> factory;

    /// <summary>Initializes the integration-test fixture.</summary>
    public CategoryEndpointsTests(WebApplicationFactory<Program> factory)
    {
        this.factory = factory;
    }

    /// <summary>Anonymous requests cannot access the administrative resource.</summary>
    [Fact]
    public async Task Anonymous_user_receives_unauthorized()
    {
        using var client = factory.CreateClient();

        var response = await client.GetAsync("/api/v1/admin/categories");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    /// <summary>An authenticated user without the Admin role receives forbidden.</summary>
    [Fact]
    public async Task Non_admin_user_receives_forbidden()
    {
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateUserAsync(userManager, assignAdminRole: false);

        try
        {
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            var login = await client.PostAsJsonAsync(
                "/api/v1/auth/login",
                new { email = user.Email, password = Password });
            Assert.Equal(HttpStatusCode.OK, login.StatusCode);

            var response = await client.GetAsync("/api/v1/admin/categories");

            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }
        finally
        {
            await DeleteUserAsync(userManager, user);
        }
    }

    /// <summary>An Admin can manage the aggregate and receives validation, conflict, and soft-delete semantics.</summary>
    [Fact]
    public async Task Admin_category_flow_honors_contract_and_soft_delete()
    {
        using var identityScope = factory.Services.CreateScope();
        var userManager = identityScope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateUserAsync(userManager, assignAdminRole: true);
        Guid? categoryId = null;

        try
        {
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            var login = await client.PostAsJsonAsync(
                "/api/v1/auth/login",
                new { email = user.Email, password = Password });
            Assert.Equal(HttpStatusCode.OK, login.StatusCode);

            var invalid = await client.PostAsJsonAsync(
                "/api/v1/admin/categories",
                new { name = "", slug = "Not Canonical" });
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);

            var slug = $"integration-{Guid.NewGuid():N}";
            var create = await client.PostAsJsonAsync(
                "/api/v1/admin/categories",
                new { name = "Integración", slug });
            Assert.Equal(HttpStatusCode.Created, create.StatusCode);
            var created = await create.Content.ReadFromJsonAsync<CategoryDto>();
            Assert.NotNull(created);
            categoryId = created.Id;

            var getCreated = await client.GetAsync($"/api/v1/admin/categories/{categoryId}");
            Assert.Equal(HttpStatusCode.OK, getCreated.StatusCode);

            var list = await client.GetFromJsonAsync<CategoryDto[]>("/api/v1/admin/categories");
            Assert.Contains(list!, category => category.Id == categoryId);

            var updateCategory = await client.PutAsJsonAsync(
                $"/api/v1/admin/categories/{categoryId}",
                new { name = "Integración actualizada", slug });
            Assert.Equal(HttpStatusCode.OK, updateCategory.StatusCode);

            var duplicateSlug = await client.PostAsJsonAsync(
                "/api/v1/admin/categories",
                new { name = "Duplicada", slug });
            Assert.Equal(HttpStatusCode.Conflict, duplicateSlug.StatusCode);

            var addAttribute = await client.PostAsJsonAsync(
                $"/api/v1/admin/categories/{categoryId}/attributes",
                new { key = "material", name = "Material", dataType = "Text", isFilterable = true });
            Assert.Equal(HttpStatusCode.Created, addAttribute.StatusCode);

            var duplicateKey = await client.PostAsJsonAsync(
                $"/api/v1/admin/categories/{categoryId}/attributes",
                new { key = "material", name = "Otro", dataType = "Text", isFilterable = false });
            Assert.Equal(HttpStatusCode.Conflict, duplicateKey.StatusCode);

            var updateAttribute = await client.PutAsJsonAsync(
                $"/api/v1/admin/categories/{categoryId}/attributes/material",
                new { name = "Peso", dataType = "Number", isFilterable = false });
            Assert.Equal(HttpStatusCode.OK, updateAttribute.StatusCode);
            var updated = await updateAttribute.Content.ReadFromJsonAsync<CategoryDto>();
            Assert.Equal("material", Assert.Single(updated!.Attributes).Key);

            var removeAttribute = await client.DeleteAsync(
                $"/api/v1/admin/categories/{categoryId}/attributes/material");
            Assert.Equal(HttpStatusCode.NoContent, removeAttribute.StatusCode);

            var removeMissingAttribute = await client.DeleteAsync(
                $"/api/v1/admin/categories/{categoryId}/attributes/material");
            Assert.Equal(HttpStatusCode.NotFound, removeMissingAttribute.StatusCode);

            var delete = await client.DeleteAsync($"/api/v1/admin/categories/{categoryId}");
            Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

            var getDeleted = await client.GetAsync($"/api/v1/admin/categories/{categoryId}");
            Assert.Equal(HttpStatusCode.NotFound, getDeleted.StatusCode);

            using var verificationScope = factory.Services.CreateScope();
            var dbContext = verificationScope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
            Assert.False(await dbContext.Categories.AnyAsync(category => category.Id == categoryId));
            var stored = await dbContext.Categories
                .IgnoreQueryFilters()
                .SingleAsync(category => category.Id == categoryId);
            Assert.True(stored.IsDeleted);
            Assert.NotNull(stored.DeletedAt);
        }
        finally
        {
            if (categoryId.HasValue)
            {
                using var cleanupScope = factory.Services.CreateScope();
                var dbContext = cleanupScope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
                var stored = await dbContext.Categories
                    .IgnoreQueryFilters()
                    .SingleOrDefaultAsync(category => category.Id == categoryId.Value);
                if (stored is not null)
                {
                    dbContext.Categories.Remove(stored);
                    await dbContext.SaveChangesAsync();
                }
            }

            await DeleteUserAsync(userManager, user);
        }
    }

    /// <summary>The migrated PostgreSQL schema enforces slug and per-category attribute-key uniqueness.</summary>
    [Fact]
    public async Task PostgreSql_schema_has_expected_migrations_and_unique_constraints()
    {
        using var scope = factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        Assert.Empty(await dbContext.Database.GetPendingMigrationsAsync());

        var firstId = Guid.NewGuid();
        var secondId = Guid.NewGuid();
        var slug = $"constraint-{Guid.NewGuid():N}";

        await using (var transaction = await dbContext.Database.BeginTransactionAsync())
        {
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"Categories\" (\"Id\", \"Name\", \"Slug\", \"IsDeleted\") VALUES ({firstId}, {"First"}, {slug}, {false})");
            await Assert.ThrowsAnyAsync<DbException>(() => dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"Categories\" (\"Id\", \"Name\", \"Slug\", \"IsDeleted\") VALUES ({secondId}, {"Second"}, {slug}, {false})"));
            await transaction.RollbackAsync();
        }

        await using (var transaction = await dbContext.Database.BeginTransactionAsync())
        {
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"Categories\" (\"Id\", \"Name\", \"Slug\", \"IsDeleted\") VALUES ({firstId}, {"First"}, {slug + "-first"}, {false})");
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"Categories\" (\"Id\", \"Name\", \"Slug\", \"IsDeleted\") VALUES ({secondId}, {"Second"}, {slug + "-second"}, {false})");
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"AttributeDefinitions\" (\"CategoryId\", \"Key\", \"Name\", \"DataType\", \"IsFilterable\") VALUES ({firstId}, {"material"}, {"Material"}, {"Text"}, {true})");
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"AttributeDefinitions\" (\"CategoryId\", \"Key\", \"Name\", \"DataType\", \"IsFilterable\") VALUES ({secondId}, {"material"}, {"Material"}, {"Text"}, {true})");
            await Assert.ThrowsAnyAsync<DbException>(() => dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO \"AttributeDefinitions\" (\"CategoryId\", \"Key\", \"Name\", \"DataType\", \"IsFilterable\") VALUES ({firstId}, {"material"}, {"Duplicada"}, {"Text"}, {false})"));
            await transaction.RollbackAsync();
        }
    }

    private static async Task<ApplicationUser> CreateUserAsync(
        UserManager<ApplicationUser> userManager,
        bool assignAdminRole)
    {
        var email = $"category-{Guid.NewGuid():N}@example.test";
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
        var created = await userManager.CreateAsync(user, Password);
        Assert.True(created.Succeeded, string.Join(", ", created.Errors.Select(error => error.Description)));
        if (assignAdminRole)
        {
            var assigned = await userManager.AddToRoleAsync(user, IdentityRoles.Admin);
            Assert.True(assigned.Succeeded, string.Join(", ", assigned.Errors.Select(error => error.Description)));
        }

        return user;
    }

    private static async Task DeleteUserAsync(
        UserManager<ApplicationUser> userManager,
        ApplicationUser user)
    {
        var removed = await userManager.DeleteAsync(user);
        Assert.True(removed.Succeeded, string.Join(", ", removed.Errors.Select(error => error.Description)));
    }
}
