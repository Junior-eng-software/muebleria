using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;
using Muebleria.Infrastructure.Identity;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Api.Tests;

/// <summary>Verifies required category filtering against the real API and PostgreSQL repository.</summary>
public sealed class ProductListEndpointsTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private const string Password = "Integration!2026";
    private const string BasePath = "/api/v1/admin/products";

    /// <summary>Missing, malformed, and empty identifiers never execute a Products query.</summary>
    [Theory]
    [InlineData("")]
    [InlineData("?categoryId=")]
    [InlineData("?categoryId=not-a-guid")]
    [InlineData("?categoryId=00000000-0000-0000-0000-000000000000")]
    public async Task Invalid_filter_returns_bad_request_without_product_query(string query)
    {
        var queries = new ProductQueries();
        using var app = WithQueries(queries);
        using var scope = app.Services.CreateScope();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateAdminAsync(manager);
        try
        {
            using var client = app.CreateClient();
            await LoginAsync(client, user);
            queries.Commands.Clear();

            Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(BasePath + query)).StatusCode);
            Assert.Empty(queries.Commands);
        }
        finally
        {
            await manager.DeleteAsync(user);
        }
    }

    /// <summary>Filtering happens in SQL and excludes both other categories and soft-deleted products.</summary>
    [Fact]
    public async Task Valid_category_returns_only_its_active_products_and_empty_category_returns_empty()
    {
        var queries = new ProductQueries();
        using var app = WithQueries(queries);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateAdminAsync(manager);
        var selected = NewCategory("selected");
        var other = NewCategory("other");
        var empty = NewCategory("empty");
        var active = NewProduct(selected.Id, "active");
        var deleted = NewProduct(selected.Id, "deleted");
        deleted.SoftDelete(DateTimeOffset.UtcNow);
        db.Categories.AddRange(selected, other, empty);
        db.Products.AddRange(active, deleted, NewProduct(other.Id, "other"));
        await db.SaveChangesAsync();
        try
        {
            using var client = app.CreateClient();
            await LoginAsync(client, user);
            queries.Commands.Clear();

            var response = await client.GetAsync($"{BasePath}?categoryId={selected.Id}");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var listed = await response.Content.ReadFromJsonAsync<ProductDto[]>();
            var result = Assert.Single(listed!);
            Assert.Equal(active.Id, result.Id);
            Assert.Equal(selected.Id, result.CategoryId);
            AssertFilteredSql(Assert.Single(queries.Commands));

            queries.Commands.Clear();
            var emptyResponse = await client.GetAsync($"{BasePath}?categoryId={empty.Id}");
            Assert.Equal(HttpStatusCode.OK, emptyResponse.StatusCode);
            Assert.Empty((await emptyResponse.Content.ReadFromJsonAsync<ProductDto[]>())!);
            AssertFilteredSql(Assert.Single(queries.Commands));
        }
        finally
        {
            await RemoveDataAsync(db, [selected.Id, other.Id, empty.Id]);
            await manager.DeleteAsync(user);
        }
    }

    /// <summary>Unavailable categories preserve 404 and do not read any product rows.</summary>
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Missing_or_deleted_category_returns_not_found_without_product_query(bool deleted)
    {
        var queries = new ProductQueries();
        using var app = WithQueries(queries);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = await CreateAdminAsync(manager);
        var unavailable = NewCategory("unavailable");
        var other = NewCategory("other");
        db.Categories.Add(other);
        db.Products.Add(NewProduct(other.Id, "other"));
        if (deleted)
        {
            // Simulate legacy data: even an active Product cannot expose a retired Category.
            unavailable.SoftDelete(DateTimeOffset.UtcNow);
            db.Categories.Add(unavailable);
            db.Products.Add(NewProduct(unavailable.Id, "unavailable"));
        }

        await db.SaveChangesAsync();
        try
        {
            using var client = app.CreateClient();
            await LoginAsync(client, user);
            queries.Commands.Clear();

            Assert.Equal(HttpStatusCode.NotFound,
                (await client.GetAsync($"{BasePath}?categoryId={unavailable.Id}")).StatusCode);
            Assert.Empty(queries.Commands);
        }
        finally
        {
            await RemoveDataAsync(db, [other.Id, unavailable.Id]);
            await manager.DeleteAsync(user);
        }
    }

    private WebApplicationFactory<Program> WithQueries(ProductQueries queries) =>
        factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<MuebleriaDbContext>>();
            services.AddDbContext<MuebleriaDbContext>((provider, options) => options
                .UseNpgsql(provider.GetRequiredService<IConfiguration>().GetConnectionString("MuebleriaDb"))
                .AddInterceptors(queries));
        }));

    private static void AssertFilteredSql(string sql)
    {
        Assert.Contains("WHERE", sql);
        Assert.Contains("\"CategoryId\" = @", sql);
        Assert.Contains("\"IsDeleted\"", sql);
    }

    private static Category NewCategory(string label) =>
        Category.Create($"List {label}", $"list-{label}-{Guid.NewGuid():N}");

    private static Product NewProduct(Guid categoryId, string label) =>
        Product.Create(categoryId, label, $"list-{label}-{Guid.NewGuid():N}", "",
            JsonDocument.Parse("{}").RootElement.Clone());

    private static async Task RemoveDataAsync(MuebleriaDbContext db, Guid[] categoryIds)
    {
        db.ChangeTracker.Clear();
        db.Products.RemoveRange(await db.Products.IgnoreQueryFilters()
            .Where(product => categoryIds.Contains(product.CategoryId)).ToListAsync());
        db.Categories.RemoveRange(await db.Categories.IgnoreQueryFilters()
            .Where(category => categoryIds.Contains(category.Id)).ToListAsync());
        await db.SaveChangesAsync();
    }

    private static async Task<ApplicationUser> CreateAdminAsync(UserManager<ApplicationUser> manager)
    {
        var email = $"product-list-{Guid.NewGuid():N}@example.test";
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
        Assert.True((await manager.CreateAsync(user, Password)).Succeeded);
        Assert.True((await manager.AddToRoleAsync(user, IdentityRoles.Admin)).Succeeded);
        return user;
    }

    private static async Task LoginAsync(HttpClient client, ApplicationUser user) =>
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/v1/auth/login",
            new { email = user.Email, password = Password })).StatusCode);

    private sealed class ProductQueries : DbCommandInterceptor
    {
        internal List<string> Commands { get; } = [];

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            if (command.CommandText.Contains("FROM \"Products\"", StringComparison.Ordinal))
            {
                Commands.Add(command.CommandText);
            }

            return ValueTask.FromResult(result);
        }
    }
}
