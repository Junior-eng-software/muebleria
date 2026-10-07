using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Muebleria.Application.Catalog;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;
using Muebleria.Infrastructure.Persistence;

namespace Muebleria.Api.Tests;

/// <summary>Exercises the anonymous catalog against PostgreSQL and inspects its executed SQL.</summary>
public sealed class CatalogEndpointsTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    private const string BasePath = "/api/v1/catalog";

    [Fact]
    public Task Product_detail_is_anonymous_read_only_with_exact_public_JSON_and_active_ordered_photos() =>
        WithDetailDataAsync(async (client, data, photos, queries) =>
        {
            var response = await client.GetAsync(DetailUrl(photos.Product.Slug));
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.False(response.Headers.Contains("Set-Cookie"));
            var detail = (await response.Content.ReadFromJsonAsync<CatalogProductDetailDto>())!;
            Assert.Equal(photos.Product.Id, detail.Id);
            Assert.Equal(data.Selected.Id, detail.CategoryId);
            Assert.Equal(photos.Product.Name, detail.Name);
            Assert.Equal(photos.Product.Slug, detail.Slug);
            Assert.Equal(photos.Product.Description, detail.Description);
            Assert.Equal("oak", detail.Attributes.GetProperty("material").GetString());
            Assert.Equal(12m, detail.Attributes.GetProperty("weight").GetDecimal());
            Assert.True(detail.Attributes.GetProperty("featured").GetBoolean());
            var expected = photos.Active.OrderBy(photo => photo.SortOrder).ThenBy(photo => photo.Id).ToArray();
            Assert.Equal(expected.Select(photo => photo.Id), detail.Photos.Select(photo => photo.Id));
            Assert.DoesNotContain(detail.Photos, photo => photo.Id == photos.Deleted.Id || photo.Id == photos.Other.Id);
            Assert.All(detail.Photos, photo =>
            {
                var original = expected.Single(item => item.Id == photo.Id);
                Assert.Equal(original.SecureUrl, photo.Url);
                Assert.Equal(original.PartLabel, photo.PartLabel);
                Assert.Equal(original.SortOrder, photo.SortOrder);
            });
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal(["id", "categoryId", "name", "slug", "description", "attributes", "photos"],
                json.RootElement.EnumerateObject().Select(property => property.Name).ToArray());
            Assert.All(json.RootElement.GetProperty("photos").EnumerateArray(), photo =>
                Assert.Equal(["id", "url", "partLabel", "sortOrder"], photo.EnumerateObject().Select(property => property.Name).ToArray()));
            Assert.DoesNotContain("private-photo-", json.RootElement.GetRawText());
            var query = Assert.Single(queries.Commands);
            Assert.Contains("\"Slug\" = @", query.Sql);
            Assert.Contains(photos.Product.Slug, query.ParameterValues);
            Assert.Contains("\"ProductPhotos\"", query.Sql);
            Assert.True(Regex.Matches(query.Sql, "\"IsDeleted\"").Count >= 2);
            Assert.Equal(HttpStatusCode.MethodNotAllowed,
                (await client.PostAsJsonAsync(DetailUrl(photos.Product.Slug), new { })).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,
                (await client.GetAsync("/api/v1/admin/products?categoryId=" + data.Selected.Id)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,
                (await client.GetAsync($"/api/v1/admin/products/{detail.Id}/photos")).StatusCode);
        });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public Task Missing_or_deleted_product_detail_is_404(bool deleted) =>
        WithDetailDataAsync(async (client, _, photos, queries) =>
        {
            var slug = "absent-" + Guid.NewGuid().ToString("N");
            if (deleted)
            {
                using var scope = factory.Services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
                var product = await db.Products.SingleAsync(item => item.Id == photos.Product.Id);
                product.SoftDelete(DateTimeOffset.UtcNow);
                await db.SaveChangesAsync();
                slug = product.Slug;
            }
            queries.Commands.Clear();
            var response = await client.GetAsync(DetailUrl(slug));
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            Assert.Empty(await response.Content.ReadAsByteArrayAsync());
        });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public Task Product_with_no_active_photos_is_200_with_empty_array(bool deletedOnly) =>
        WithDataAsync(async (client, data, _) =>
        {
            var product = data.Active[0];
            if (deletedOnly)
            {
                using var scope = factory.Services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
                var stored = await db.Products.SingleAsync(item => item.Id == product.Id);
                var photo = stored.AddPhoto("https://images.example.test/deleted.jpg", "private-photo-" + Guid.NewGuid().ToString("N"), null, 0);
                stored.SoftDeletePhoto(photo.Id, DateTimeOffset.UtcNow);
                await db.SaveChangesAsync();
            }
            var response = await client.GetAsync(DetailUrl(product.Slug));
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal(JsonValueKind.Array, json.RootElement.GetProperty("photos").ValueKind);
            Assert.Equal(0, json.RootElement.GetProperty("photos").GetArrayLength());
        });

    [Theory]
    [InlineData("Mesa Roble")]
    [InlineData("Mesa-roble")]
    [InlineData("mesa--roble")]
    [InlineData("mesa-roble-")]
    [InlineData("mesa_roble")]
    [InlineData("mé sa")]
    public Task Invalid_detail_slug_is_400_without_Product_SQL(string slug) =>
        AssertInvalidDetailSlugAsync(slug);

    [Fact]
    public Task Detail_slug_longer_than_200_is_400_without_Product_SQL() =>
        AssertInvalidDetailSlugAsync(new string('a', 201));

    [Fact]
    public Task Detail_slug_of_exactly_200_characters_can_be_resolved() =>
        WithDataAsync(async (client, data, _) =>
        {
            var slug = new string('a', 160) + "-detail-" + Guid.NewGuid().ToString("N");
            Assert.Equal(200, slug.Length);
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
            var product = await db.Products.SingleAsync(item => item.Id == data.Active[0].Id);
            product.Update(product.CategoryId, product.Name, slug, product.Description, product.Attributes);
            await db.SaveChangesAsync();
            Assert.Equal(HttpStatusCode.OK, (await client.GetAsync(DetailUrl(slug))).StatusCode);
        });

    [Fact]
    public Task Public_detail_repository_is_untracked_scoped_and_uses_global_filters() =>
        WithDetailDataAsync(async (_, _, photos, _) =>
        {
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
            Assert.Empty(db.ChangeTracker.Entries());
            var repository = new ProductRepository(db);
            var product = await repository.GetCatalogDetailBySlugAsync(photos.Product.Slug, default);
            Assert.NotNull(product);
            Assert.Equal(photos.Product.Id, product.Id);
            Assert.False(product.IsDeleted);
            Assert.Equal(photos.Active.Select(photo => photo.Id).OrderBy(id => id), product.Photos.Select(photo => photo.Id).OrderBy(id => id));
            Assert.All(product.Photos, photo =>
            {
                Assert.False(photo.IsDeleted);
                Assert.Equal(product.Id, photo.ProductId);
            });
            Assert.Empty(db.ChangeTracker.Entries());
        });

    [Fact]
    public Task Public_list_stays_lightweight_even_when_products_have_photos() =>
        WithDetailDataAsync(async (client, data, _, queries) =>
        {
            var response = await client.GetAsync(ProductsUrl(data.Selected));
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.All(json.RootElement.GetProperty("items").EnumerateArray(), product =>
                Assert.Equal(["id", "categoryId", "name", "slug", "description", "attributes"],
                    product.EnumerateObject().Select(property => property.Name).ToArray()));
            Assert.DoesNotContain("ProductPhotos", Assert.Single(queries.Commands).Sql);
        });

    [Fact]
    public void Detail_is_discoverable_with_anonymous_Catalog_metadata_and_response_contracts()
    {
        var detail = Assert.Single(factory.Services.GetRequiredService<IApiDescriptionGroupCollectionProvider>()
            .ApiDescriptionGroups.Items.SelectMany(group => group.Items),
            description => description.RelativePath == "api/v1/catalog/products/{slug}");
        Assert.Equal("GET", detail.HttpMethod);
        Assert.Contains(detail.ActionDescriptor.EndpointMetadata, metadata => metadata is IAllowAnonymous);
        Assert.Contains(detail.SupportedResponseTypes, response => response.StatusCode == 200 && response.Type == typeof(CatalogProductDetailDto));
        Assert.Contains(detail.SupportedResponseTypes, response => response.StatusCode == 400);
        Assert.Contains(detail.SupportedResponseTypes, response => response.StatusCode == 404);
        Assert.Contains(detail.ParameterDescriptions, parameter => parameter.Name == "slug" && parameter.Source.Id == "Path");
    }

    private Task AssertInvalidDetailSlugAsync(string slug) =>
        WithDataAsync(async (client, _, queries) =>
        {
            var response = await client.GetAsync(DetailUrl(slug));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.True(json.RootElement.GetProperty("errors").TryGetProperty("slug", out var slugErrors));
            Assert.Equal(JsonValueKind.Array, slugErrors.ValueKind);
            Assert.Empty(queries.Commands);
        });

    private Task WithDetailDataAsync(Func<HttpClient, Data, DetailPhotos, ProductQueries, Task> verify) =>
        WithDataAsync(async (client, data, queries) =>
        {
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
            var product = await db.Products.SingleAsync(item => item.Id == data.Active[0].Id);
            var active = new[]
            {
                AddTestPhoto(product, "last", "Tablero", 5),
                AddTestPhoto(product, "tie-a", "Pata", 1),
                AddTestPhoto(product, "tie-b", null, 1),
            };
            var deleted = AddTestPhoto(product, "deleted", null, 0);
            product.SoftDeletePhoto(deleted.Id, DateTimeOffset.UtcNow);
            var otherProduct = await db.Products.SingleAsync(item => item.Id == data.Active[1].Id);
            var other = AddTestPhoto(otherProduct, "other", "Respaldo", 0);
            await db.SaveChangesAsync();
            queries.Commands.Clear();
            await verify(client, data, new DetailPhotos(product, active, deleted, other), queries);
        });

    private static ProductPhoto AddTestPhoto(Product product, string name, string? label, int order) =>
        product.AddPhoto($"https://images.example.test/{name}.jpg", "private-photo-" + Guid.NewGuid().ToString("N"), label, order);

    private static string DetailUrl(string slug) => BasePath + "/products/" + Uri.EscapeDataString(slug);

    private sealed record DetailPhotos(Product Product, ProductPhoto[] Active, ProductPhoto Deleted, ProductPhoto Other);

    [Fact]
    public Task Categories_are_anonymous_active_and_expose_only_public_filters() =>
        WithDataAsync(async (client, data, _) =>
        {
            var response = await client.GetAsync(BasePath + "/categories");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var categories = (await response.Content.ReadFromJsonAsync<CatalogCategoryDto[]>())!;
            Assert.DoesNotContain(categories, category => category.Id == data.DeletedCategory.Id);
            var selected = Assert.Single(categories, category => category.Id == data.Selected.Id);
            Assert.Equal(data.Selected.Slug, selected.Slug);
            Assert.Equal(["featured", "material", "weight"], selected.Filters.Select(filter => filter.Key).ToArray());
            Assert.Equal(["Boolean", "Text", "Number"], selected.Filters.Select(filter => filter.DataType).ToArray());
            Assert.DoesNotContain(selected.Filters, filter => filter.Key == "internal");
            var ours = categories.Where(category => data.CategoryIds.Contains(category.Id)).ToArray();
            Assert.Equal([data.Empty.Id, data.Other.Id, data.Selected.Id], ours.Select(category => category.Id).ToArray());
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.All(json.RootElement.EnumerateArray(), category =>
                Assert.Equal(["id", "name", "slug", "filters"], category.EnumerateObject().Select(property => property.Name).ToArray()));
        });

    [Fact]
    public Task Products_are_anonymous_read_only_and_admin_routes_remain_protected() =>
        WithDataAsync(async (client, data, queries) =>
        {
            var response = await client.GetAsync(ProductsUrl(data.Selected));
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var page = (await response.Content.ReadFromJsonAsync<CatalogProductPageDto>())!;
            Assert.Equal(data.Active.Select(product => product.Id).ToArray(), page.Items.Select(product => product.Id).ToArray());
            Assert.All(page.Items, product => Assert.Equal(data.Selected.Id, product.CategoryId));
            Assert.Null(page.NextCursor);
            AssertServerQuery(Assert.Single(queries.Commands), 13);
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal(["items", "nextCursor"], json.RootElement.EnumerateObject().Select(property => property.Name).ToArray());
            Assert.All(json.RootElement.GetProperty("items").EnumerateArray(), product =>
                Assert.Equal(["id", "categoryId", "name", "slug", "description", "attributes"],
                    product.EnumerateObject().Select(property => property.Name).ToArray()));
            Assert.Equal(HttpStatusCode.MethodNotAllowed,
                (await client.PostAsJsonAsync(BasePath + "/products", new { })).StatusCode);
            Assert.Equal(HttpStatusCode.MethodNotAllowed,
                (await client.PostAsJsonAsync(BasePath + "/categories", new { })).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,
                (await client.GetAsync("/api/v1/admin/products?categoryId=" + data.Selected.Id)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,
                (await client.GetAsync("/api/v1/admin/categories")).StatusCode);
        });

    [Theory]
    [InlineData("filter.material=oak", 3)]
    [InlineData("filter.weight=12.0", 3)]
    [InlineData("filter.featured=true", 4)]
    [InlineData("filter.featured=false", 1)]
    [InlineData("filter.material=oak&filter.weight=12&filter.featured=true", 1)]
    [InlineData("filter.material=Oak", 1)]
    public Task Typed_JSONB_filters_are_combined_in_SQL(string filter, int expectedCount) =>
        WithDataAsync(async (client, data, queries) =>
        {
            var response = await client.GetAsync(ProductsUrl(data.Selected) + "&" + filter);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var page = (await response.Content.ReadFromJsonAsync<CatalogProductPageDto>())!;
            Assert.Equal(expectedCount, page.Items.Count);
            Assert.All(page.Items, product => Assert.Equal(data.Selected.Id, product.CategoryId));
            var command = Assert.Single(queries.Commands);
            AssertServerQuery(command, 13);
            Assert.Equal(filter.Split('&').Length, Regex.Matches(command.Sql, "@>").Count);
            if (expectedCount == 1 && filter.Contains("&", StringComparison.Ordinal))
            {
                Assert.Equal(data.Active[0].Id, page.Items[0].Id);
                Assert.Contains(" AND ", command.Sql);
            }
            if (filter.StartsWith("filter.weight", StringComparison.Ordinal))
                Assert.DoesNotContain(page.Items, product => product.Id == data.Active[4].Id);
        });

    [Theory]
    [InlineData("")]
    [InlineData("category=")]
    [InlineData("category=Not%20Canonical")]
    [InlineData("category={slug}&limit=0")]
    [InlineData("category={slug}&limit=25")]
    [InlineData("category={slug}&limit=")]
    [InlineData("category={slug}&limit=1.5")]
    [InlineData("category={slug}&cursor=")]
    [InlineData("category={slug}&cursor=not-a-cursor!")]
    [InlineData("category={slug}&cursor=e30")]
    [InlineData("category={slug}&filter.unknown=x")]
    [InlineData("category={slug}&filter.internal=x")]
    [InlineData("category={slug}&filter.material=")]
    [InlineData("category={slug}&filter.material=oak%00wood")]
    [InlineData("category={slug}&filter.weight=12%2C5")]
    [InlineData("category={slug}&filter.featured=1")]
    [InlineData("category={slug}&filter.featured=True")]
    [InlineData("category={slug}&filter.=x")]
    [InlineData("category={slug}&filter.material=oak&filter.material=pine")]
    [InlineData("category={slug}&category={slug}")]
    [InlineData("category={slug}&limit=1&limit=2")]
    [InlineData("category={slug}&offset=1")]
    public Task Invalid_query_is_400_before_any_Product_SQL(string query) =>
        WithDataAsync(async (client, data, queries) =>
        {
            var response = await client.GetAsync(BasePath + "/products?" + query.Replace("{slug}", data.Selected.Slug));
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            Assert.Empty(queries.Commands);
        });

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public Task Unavailable_category_is_404_before_any_Product_SQL(bool deleted) =>
        WithDataAsync(async (client, data, queries) =>
        {
            var slug = deleted ? data.DeletedCategory.Slug : "absent-" + Guid.NewGuid().ToString("N");
            Assert.Equal(HttpStatusCode.NotFound,
                (await client.GetAsync(BasePath + "/products?category=" + slug)).StatusCode);
            Assert.Empty(queries.Commands);
        });

    [Fact]
    public Task Empty_category_returns_empty_page_and_maximum_limit_is_bounded() =>
        WithDataAsync(async (client, data, queries) =>
        {
            var page = await client.GetFromJsonAsync<CatalogProductPageDto>(ProductsUrl(data.Empty) + "&limit=24");
            Assert.Empty(page!.Items);
            Assert.Null(page.NextCursor);
            AssertServerQuery(Assert.Single(queries.Commands), 25);
        });

    [Fact]
    public Task Cursor_pages_use_Name_and_Id_without_repeats_and_end_with_null() =>
        WithDataAsync(async (client, data, queries) =>
        {
            // Include ties to exercise the UUID part of the keyset predicate.
            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
            var ties = Enumerable.Range(0, 3).Select(_ => NewProduct(data.Selected.Id, "Alpha", "{}"))
                .OrderBy(product => product.Id).ToArray();
            db.Products.AddRange(ties);
            await db.SaveChangesAsync();
            var expected = data.Active.Concat(ties).OrderBy(product => product.Name, StringComparer.Ordinal)
                .ThenBy(product => product.Id).Select(product => product.Id).ToArray();
            var collected = new List<Guid>();
            string? cursor = null;
            var pageCount = 0;
            do
            {
                queries.Commands.Clear();
                var url = ProductsUrl(data.Selected) + "&limit=2" +
                    (cursor is null ? "" : "&cursor=" + Uri.EscapeDataString(cursor));
                var response = await client.GetAsync(url);
                Assert.Equal(HttpStatusCode.OK, response.StatusCode);
                var page = (await response.Content.ReadFromJsonAsync<CatalogProductPageDto>())!;
                Assert.InRange(page.Items.Count, 1, 2);
                collected.AddRange(page.Items.Select(product => product.Id));
                var sql = Assert.Single(queries.Commands);
                AssertServerQuery(sql, 3);
                if (cursor is not null)
                {
                    Assert.Contains("\"Name\" >", sql.Sql);
                    Assert.Contains("\"Id\" >", sql.Sql);
                }
                cursor = page.NextCursor;
                pageCount++;
                Assert.InRange(pageCount, 1, 4);
            } while (cursor is not null);
            Assert.Equal(expected, collected);
            Assert.Equal(collected.Count, collected.Distinct().Count());
            Assert.Equal(4, pageCount);
        });

    [Fact]
    public Task Cursor_from_other_category_or_filters_is_400_without_Product_SQL() =>
        WithDataAsync(async (client, data, queries) =>
        {
            var page = (await client.GetFromJsonAsync<CatalogProductPageDto>(ProductsUrl(data.Selected) + "&limit=1"))!;
            Assert.NotNull(page.NextCursor);
            foreach (var query in new[]
            {
                ProductsUrl(data.Other), ProductsUrl(data.Selected) + "&filter.material=oak",
            })
            {
                queries.Commands.Clear();
                Assert.Equal(HttpStatusCode.BadRequest,
                    (await client.GetAsync(query + "&cursor=" + Uri.EscapeDataString(page.NextCursor!))).StatusCode);
                Assert.Empty(queries.Commands);
            }
        });

    [Fact]
    public Task Cursor_and_JSONB_filters_remain_in_the_same_bounded_SQL_query() =>
        WithDataAsync(async (client, data, queries) =>
        {
            var first = (await client.GetFromJsonAsync<CatalogProductPageDto>(
                ProductsUrl(data.Selected) + "&limit=1&filter.material=oak"))!;
            Assert.Equal(data.Active[0].Id, Assert.Single(first.Items).Id);
            Assert.NotNull(first.NextCursor);
            queries.Commands.Clear();
            var second = (await client.GetFromJsonAsync<CatalogProductPageDto>(
                ProductsUrl(data.Selected) + "&limit=2&filter.material=oak&cursor=" + first.NextCursor))!;
            Assert.Equal([data.Active[1].Id, data.Active[4].Id], second.Items.Select(product => product.Id).ToArray());
            Assert.Null(second.NextCursor);
            var command = Assert.Single(queries.Commands);
            AssertServerQuery(command, 3);
            Assert.Contains("@>", command.Sql);
            Assert.Contains("\"Name\" >", command.Sql);
            Assert.Contains("\"Id\" >", command.Sql);
        });

    [Fact]
    public void Public_endpoints_are_discoverable_with_response_contracts()
    {
        var descriptions = factory.Services.GetRequiredService<IApiDescriptionGroupCollectionProvider>()
            .ApiDescriptionGroups.Items.SelectMany(group => group.Items).ToArray();
        var categories = Assert.Single(descriptions, description => description.RelativePath == "api/v1/catalog/categories");
        var products = Assert.Single(descriptions, description => description.RelativePath == "api/v1/catalog/products");
        Assert.Equal("GET", categories.HttpMethod);
        Assert.Equal("GET", products.HttpMethod);
        Assert.Contains(categories.SupportedResponseTypes, response => response.StatusCode == 200);
        Assert.Contains(products.SupportedResponseTypes, response => response.StatusCode == 200 && response.Type == typeof(CatalogProductPageDto));
        Assert.Contains(products.SupportedResponseTypes, response => response.StatusCode == 400);
        Assert.Contains(products.SupportedResponseTypes, response => response.StatusCode == 404);
    }

    private async Task WithDataAsync(Func<HttpClient, Data, ProductQueries, Task> verify)
    {
        var queries = new ProductQueries();
        using var app = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            // Public reads must not sign uploads or verify/call remote image storage.
            services.RemoveAll<IImageStorage>();
            services.AddSingleton<IImageStorage>(new ForbiddenCatalogImageStorage());
            services.RemoveAll<DbContextOptions<MuebleriaDbContext>>();
            services.AddDbContext<MuebleriaDbContext>((provider, options) => options
                .UseNpgsql(provider.GetRequiredService<IConfiguration>().GetConnectionString("MuebleriaDb"))
                .AddInterceptors(queries));
        }));
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<MuebleriaDbContext>();
        var data = new Data();
        db.Categories.AddRange(data.Selected, data.Other, data.Empty, data.DeletedCategory);
        db.Products.AddRange(data.Active);
        var deleted = NewProduct(data.Selected.Id, "Deleted", "{\"material\":\"oak\",\"weight\":12,\"featured\":true}");
        deleted.SoftDelete(DateTimeOffset.UtcNow);
        db.Products.AddRange(deleted,
            NewProduct(data.Other.Id, "Other", "{\"material\":\"oak\",\"weight\":12,\"featured\":true}"),
            NewProduct(data.DeletedCategory.Id, "Retired category", "{}"));
        await db.SaveChangesAsync();
        try
        {
            using var client = app.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
            queries.Commands.Clear();
            await verify(client, data, queries);
        }
        finally
        {
            db.ChangeTracker.Clear();
            db.ProductPhotos.RemoveRange(await db.ProductPhotos.IgnoreQueryFilters()
                .Where(photo => db.Products.IgnoreQueryFilters().Any(product =>
                    product.Id == photo.ProductId && data.CategoryIds.Contains(product.CategoryId))).ToListAsync());
            db.Products.RemoveRange(await db.Products.IgnoreQueryFilters()
                .Where(product => data.CategoryIds.Contains(product.CategoryId)).ToListAsync());
            db.Categories.RemoveRange(await db.Categories.IgnoreQueryFilters()
                .Where(category => data.CategoryIds.Contains(category.Id)).ToListAsync());
            await db.SaveChangesAsync();
        }
    }

    private static void AssertServerQuery(Command command, int fetchSize)
    {
        Assert.Contains("WHERE", command.Sql);
        Assert.Contains("\"CategoryId\" = @", command.Sql);
        Assert.Contains("\"IsDeleted\"", command.Sql);
        Assert.Matches("ORDER BY .*\"Name\", .*\"Id\"", command.Sql);
        Assert.Contains("LIMIT @", command.Sql);
        Assert.Contains(command.ParameterValues, value => value is int count && count == fetchSize);
        Assert.DoesNotContain("OFFSET", command.Sql);
        Assert.DoesNotContain("count(", command.Sql, StringComparison.OrdinalIgnoreCase);
    }

    private static string ProductsUrl(Category category) => BasePath + "/products?category=" + category.Slug;

    private static Product NewProduct(Guid categoryId, string name, string attributes) =>
        Product.Create(categoryId, name, "catalog-product-" + Guid.NewGuid().ToString("N"), "Description",
            JsonDocument.Parse(attributes).RootElement.Clone());

    private sealed class Data
    {
        internal Category Selected { get; } = NewCategory("Sillas");
        internal Category Other { get; } = NewCategory("Other");
        internal Category Empty { get; } = NewCategory("Empty");
        internal Category DeletedCategory { get; } = NewCategory("Retired");
        internal Guid[] CategoryIds => [Selected.Id, Other.Id, Empty.Id, DeletedCategory.Id];
        internal Product[] Active { get; }

        internal Data()
        {
            Selected.AddAttribute("material", "Material", AttributeDataType.Text, true);
            Selected.AddAttribute("weight", "Weight", AttributeDataType.Number, true);
            Selected.AddAttribute("featured", "Featured", AttributeDataType.Boolean, true);
            Selected.AddAttribute("internal", "Internal", AttributeDataType.Text, false);
            DeletedCategory.SoftDelete(DateTimeOffset.UtcNow);
            Active = [
                NewProduct(Selected.Id, "Alpha", "{\"material\":\"oak\",\"weight\":12,\"featured\":true}"),
                NewProduct(Selected.Id, "Bravo", "{\"material\":\"oak\",\"weight\":13,\"featured\":false}"),
                NewProduct(Selected.Id, "Charlie", "{\"material\":\"pine\",\"weight\":12,\"featured\":true}"),
                NewProduct(Selected.Id, "Delta", "{\"material\":\"Oak\",\"weight\":12,\"featured\":true}"),
                NewProduct(Selected.Id, "Echo", "{\"material\":\"oak\",\"weight\":\"12\",\"featured\":true}"),
            ];
        }

        private static Category NewCategory(string name) => Category.Create(name, "catalog-category-" + Guid.NewGuid().ToString("N"));
    }

    private sealed record Command(string Sql, object?[] ParameterValues);

    private sealed class ForbiddenCatalogImageStorage : IImageStorage
    {
        public UploadAuthorization CreateUploadAuthorization(Guid productId) =>
            throw new InvalidOperationException("Catalog reads must not sign uploads.");

        public Task<VerifiedImage> VerifyUploadAsync(Guid productId, string publicId, string secureUrl,
            long version, string signature, CancellationToken cancellationToken) =>
            throw new InvalidOperationException("Catalog reads must not call image storage.");
    }

    private sealed class ProductQueries : DbCommandInterceptor
    {
        internal List<Command> Commands { get; } = [];
        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
            DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
            CancellationToken cancellationToken = default)
        {
            if (command.CommandText.Contains("FROM \"Products\"", StringComparison.Ordinal))
                Commands.Add(new Command(command.CommandText, command.Parameters.Cast<DbParameter>().Select(parameter => parameter.Value).ToArray()));
            return ValueTask.FromResult(result);
        }
    }
}
