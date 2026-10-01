using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Api.Tests;

/// <summary>Exercises the protected Product API and PostgreSQL jsonb constraints.</summary>
public sealed class ProductEndpointsTests : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Password = "Integration!2026";
    private readonly WebApplicationFactory<Program> factory;

    /// <summary>Initializes the API fixture.</summary>
    public ProductEndpointsTests(WebApplicationFactory<Program> factory) => this.factory = factory;

    /// <summary>Anonymous access is rejected.</summary>
    [Fact]
    public async Task Anonymous_user_receives_unauthorized()
    {
        using var client = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized,
            (await client.GetAsync("/api/v1/admin/products")).StatusCode);
    }

    /// <summary>A non-Admin user cannot list products.</summary>
    [Fact]
    public async Task Non_admin_user_receives_forbidden()
    {
        using var scope = factory.Services.CreateScope();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateUserAsync(manager, false);
        try
        {
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            await LoginAsync(client, user);
            Assert.Equal(HttpStatusCode.Forbidden,
                (await client.GetAsync("/api/v1/admin/products")).StatusCode);
        }
        finally
        {
            await manager.DeleteAsync(user);
        }
    }

    /// <summary>Admin CRUD preserves JSON primitive types and cross-aggregate guards.</summary>
    [Fact]
    public async Task Admin_product_flow_and_attribute_usage()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var productRepository = scope.ServiceProvider.GetRequiredService<IProductRepository>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateUserAsync(manager, true);
        var category = Category.Create("Product test", $"product-test-{Guid.NewGuid():N}");
        category.AddAttribute("material", "Material", AttributeDataType.Text, true);
        category.AddAttribute("weight", "Weight", AttributeDataType.Number, false);
        category.AddAttribute("featured", "Featured", AttributeDataType.Boolean, false);
        await db.Categories.AddAsync(category);
        await db.SaveChangesAsync();
        Guid? productId = null;

        try
        {
            using var client = factory.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true });
            await LoginAsync(client, user);
            var slug = $"product-{Guid.NewGuid():N}";
            var payload = new
            {
                categoryId = category.Id,
                name = "Mesa",
                slug,
                description = "Plain text",
                attributes = new { material = "oak", weight = 12.5, featured = true },
            };

            var invalid = await client.PostAsJsonAsync("/api/v1/admin/products", new
            {
                payload.categoryId,
                payload.name,
                payload.slug,
                payload.description,
                attributes = new { material = new[] { "oak" } },
            });
            Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsJsonAsync(
                "/api/v1/admin/products", new
                {
                    categoryId = Guid.NewGuid(),
                    payload.name,
                    payload.slug,
                    payload.description,
                    payload.attributes
                })).StatusCode);

            var create = await client.PostAsJsonAsync("/api/v1/admin/products", payload);
            Assert.Equal(HttpStatusCode.Created, create.StatusCode);
            var created = await create.Content.ReadFromJsonAsync<ProductDto>();
            Assert.NotNull(created);
            productId = created.Id;
            Assert.True(await productRepository.ActiveExistsByCategoryAsync(category.Id, CancellationToken.None));
            Assert.False(await productRepository.ActiveExistsByCategoryAsync(Guid.NewGuid(), CancellationToken.None));
            Assert.Equal(JsonValueKind.String, created.Attributes.GetProperty("material").ValueKind);
            Assert.Equal(JsonValueKind.Number, created.Attributes.GetProperty("weight").ValueKind);
            Assert.Equal(JsonValueKind.True, created.Attributes.GetProperty("featured").ValueKind);

            Assert.Equal(HttpStatusCode.OK,
                (await client.GetAsync($"/api/v1/admin/products/{productId}")).StatusCode);
            var listed = await client.GetFromJsonAsync<ProductDto[]>(
                $"/api/v1/admin/products?categoryId={category.Id}");
            Assert.Contains(listed!, product => product.Id == productId);
            Assert.Equal(HttpStatusCode.NotFound,
                (await client.GetAsync($"/api/v1/admin/products/{Guid.NewGuid()}")).StatusCode);

            Assert.Equal(HttpStatusCode.Conflict,
                (await client.PostAsJsonAsync("/api/v1/admin/products", payload)).StatusCode);
            var blockedCategoryDelete = await client.DeleteAsync($"/api/v1/admin/categories/{category.Id}");
            Assert.Equal(HttpStatusCode.Conflict, blockedCategoryDelete.StatusCode);
            using (var error = JsonDocument.Parse(await blockedCategoryDelete.Content.ReadAsStringAsync()))
            {
                Assert.Contains("active products", error.RootElement.GetProperty("error").GetString());
            }

            db.ChangeTracker.Clear();
            Assert.False((await db.Categories.SingleAsync(item => item.Id == category.Id)).IsDeleted);
            Assert.False((await db.Products.SingleAsync(item => item.Id == productId)).IsDeleted);
            Assert.Equal(HttpStatusCode.Conflict,
                (await client.DeleteAsync($"/api/v1/admin/categories/{category.Id}/attributes/material")).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict,
                (await client.PutAsJsonAsync($"/api/v1/admin/categories/{category.Id}/attributes/material",
                    new { name = "Material", dataType = "Number", isFilterable = true })).StatusCode);
            Assert.Equal(HttpStatusCode.OK,
                (await client.PutAsJsonAsync($"/api/v1/admin/categories/{category.Id}/attributes/material",
                    new { name = "Material nuevo", dataType = "Text", isFilterable = false })).StatusCode);

            var update = await client.PutAsJsonAsync($"/api/v1/admin/products/{productId}",
                new
                {
                    payload.categoryId,
                    name = "Mesa nueva",
                    payload.slug,
                    payload.description,
                    attributes = new { material = "oak", weight = 13.5, featured = false }
                });
            Assert.Equal(HttpStatusCode.OK, update.StatusCode);
            db.ChangeTracker.Clear();
            var changed = await db.Products.SingleAsync(product => product.Id == productId);
            Assert.Equal(13.5, changed.Attributes.GetProperty("weight").GetDouble());
            Assert.Equal(JsonValueKind.False, changed.Attributes.GetProperty("featured").ValueKind);
            Assert.Equal(HttpStatusCode.NotFound,
                (await client.PutAsJsonAsync($"/api/v1/admin/products/{Guid.NewGuid()}", payload)).StatusCode);

            Assert.Equal(HttpStatusCode.NoContent,
                (await client.DeleteAsync($"/api/v1/admin/products/{productId}")).StatusCode);
            Assert.False(await productRepository.ActiveExistsByCategoryAsync(category.Id, CancellationToken.None));
            Assert.Equal(HttpStatusCode.NotFound,
                (await client.GetAsync($"/api/v1/admin/products/{productId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict,
                (await client.PostAsJsonAsync("/api/v1/admin/products", payload)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,
                (await client.DeleteAsync($"/api/v1/admin/categories/{category.Id}/attributes/material")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,
                (await client.DeleteAsync($"/api/v1/admin/categories/{category.Id}")).StatusCode);

            db.ChangeTracker.Clear();
            var stored = await db.Products.IgnoreQueryFilters().SingleAsync(product => product.Id == productId);
            Assert.True(stored.IsDeleted);
            Assert.NotNull(stored.DeletedAt);
            Assert.Equal(13.5, stored.Attributes.GetProperty("weight").GetDouble());
            Assert.False(await db.Products.AnyAsync(product => product.Id == productId));
            Assert.True((await db.Categories.IgnoreQueryFilters().SingleAsync(item => item.Id == category.Id)).IsDeleted);
        }
        finally
        {
            db.ChangeTracker.Clear();
            if (productId.HasValue)
            {
                var stored = await db.Products.IgnoreQueryFilters().SingleOrDefaultAsync(product => product.Id == productId);
                if (stored is not null)
                {
                    db.Products.Remove(stored);
                }
            }

            var storedCategory = await db.Categories.IgnoreQueryFilters().SingleAsync(item => item.Id == category.Id);
            db.Categories.Remove(storedCategory);
            await db.SaveChangesAsync();
            await manager.DeleteAsync(user);
        }
    }

    /// <summary>Migration exposes jsonb, GIN, FK, CategoryId, and unconditional unique Slug indexes.</summary>
    [Fact]
    public async Task PostgreSql_schema_has_product_indexes_and_constraints()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        Assert.Empty(await db.Database.GetPendingMigrationsAsync());
        var connection = db.Database.GetDbConnection();
        await connection.OpenAsync();
        try
        {
            await using var command = connection.CreateCommand();
            command.CommandText = """
                SELECT column_name, data_type FROM information_schema.columns
                WHERE table_name = 'Products' AND column_name = 'Attributes';
                """;
            await using (var reader = await command.ExecuteReaderAsync())
            {
                Assert.True(await reader.ReadAsync());
                Assert.Equal("jsonb", reader.GetString(1));
            }

            command.CommandText = """
                SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'Products';
                """;
            var indexes = new Dictionary<string, string>();
            await using (var reader = await command.ExecuteReaderAsync())
            {
                while (await reader.ReadAsync())
                {
                    indexes.Add(reader.GetString(0), reader.GetString(1));
                }
            }

            Assert.Contains("USING gin", indexes["IX_Products_Attributes"]);
            Assert.Contains("Attributes", indexes["IX_Products_Attributes"]);
            Assert.Contains("CategoryId", indexes["IX_Products_CategoryId"]);
            Assert.Contains("UNIQUE", indexes["IX_Products_Slug"]);
            Assert.DoesNotContain("WHERE", indexes["IX_Products_Slug"]);

            command.CommandText = """
                SELECT pg_get_constraintdef(oid) FROM pg_constraint
                WHERE conname = 'FK_Products_Categories_CategoryId';
                """;
            var foreignKey = (string?)await command.ExecuteScalarAsync();
            Assert.NotNull(foreignKey);
            Assert.Contains("ON DELETE RESTRICT", foreignKey);
        }
        finally
        {
            await connection.CloseAsync();
        }
    }

    private static async Task<ApplicationUser> CreateUserAsync(UserManager<ApplicationUser> manager, bool admin)
    {
        var email = $"product-{Guid.NewGuid():N}@example.test";
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
        Assert.True((await manager.CreateAsync(user, Password)).Succeeded);
        if (admin)
        {
            Assert.True((await manager.AddToRoleAsync(user, IdentityRoles.Admin)).Succeeded);
        }

        return user;
    }

    private static async Task LoginAsync(HttpClient client, ApplicationUser user)
    {
        var response = await client.PostAsJsonAsync("/api/v1/auth/login",
            new { email = user.Email, password = Password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
