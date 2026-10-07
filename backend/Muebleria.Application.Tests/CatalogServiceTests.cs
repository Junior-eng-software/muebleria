using System.Text.Json;
using FluentValidation;
using Muebleria.Application.Catalog;
using Muebleria.Application.Categories;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Tests;

/// <summary>Public catalog validation is completed before any Product repository call.</summary>
public sealed class CatalogServiceTests
{
    [Fact]
    public async Task Detail_resolves_canonical_slug_and_maps_basic_fields_and_typed_attributes()
    {
        var (service, products, category) = Setup();
        var product = Product.Create(category.Id, "Mesa de roble", "mesa-comedor-roble", "Descripción",
            Json("{\"material\":\"Roble\",\"width\":120.5,\"featured\":false}"));
        products.Detail = product;
        using var cancellation = new CancellationTokenSource();

        var detail = await service.GetProductDetailAsync(product.Slug, cancellation.Token);

        Assert.Equal(product.Id, detail.Id);
        Assert.Equal(category.Id, detail.CategoryId);
        Assert.Equal(product.Name, detail.Name);
        Assert.Equal(product.Slug, detail.Slug);
        Assert.Equal(product.Description, detail.Description);
        Assert.Equal("Roble", detail.Attributes.GetProperty("material").GetString());
        Assert.Equal(120.5m, detail.Attributes.GetProperty("width").GetDecimal());
        Assert.False(detail.Attributes.GetProperty("featured").GetBoolean());
        Assert.Equal(product.Slug, products.LastDetailSlug);
        Assert.Equal(cancellation.Token, products.LastDetailCancellationToken);
        Assert.Equal(1, products.DetailCalls);
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Detail_maps_only_active_photos_in_SortOrder_then_Id_order()
    {
        var (service, products, category) = Setup();
        var product = Product.Create(category.Id, "Mesa", "mesa", "", Json("{}"));
        var last = product.AddPhoto("https://images.example.test/last.jpg", "internal-last", "Tablero", 5);
        var tieA = product.AddPhoto("https://images.example.test/a.jpg", "internal-a", "Pata", 1);
        var tieB = product.AddPhoto("https://images.example.test/b.jpg", "internal-b", null, 1);
        var deleted = product.AddPhoto("https://images.example.test/deleted.jpg", "internal-deleted", null, 0);
        product.SoftDeletePhoto(deleted.Id, DateTimeOffset.UtcNow);
        products.Detail = product;

        var detail = await service.GetProductDetailAsync("mesa", default);

        var expected = new[] { tieA, tieB }.OrderBy(photo => photo.Id).Append(last).ToArray();
        Assert.Equal(expected.Select(photo => photo.Id), detail.Photos.Select(photo => photo.Id));
        Assert.DoesNotContain(detail.Photos, photo => photo.Id == deleted.Id);
        Assert.All(detail.Photos, photo =>
        {
            var original = expected.Single(item => item.Id == photo.Id);
            Assert.Equal(original.SecureUrl, photo.Url);
            Assert.Equal(original.PartLabel, photo.PartLabel);
            Assert.Equal(original.SortOrder, photo.SortOrder);
        });
        var json = JsonSerializer.SerializeToElement(detail, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        Assert.Equal(["id", "categoryId", "name", "slug", "description", "attributes", "photos"],
            json.EnumerateObject().Select(property => property.Name).ToArray());
        Assert.All(json.GetProperty("photos").EnumerateArray(), photo =>
            Assert.Equal(["id", "url", "partLabel", "sortOrder"], photo.EnumerateObject().Select(property => property.Name).ToArray()));
        Assert.DoesNotContain("internal-", json.GetRawText());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Detail_with_no_active_photos_returns_empty_array(bool deletedOnly)
    {
        var (service, products, category) = Setup();
        var product = Product.Create(category.Id, "Mesa", "mesa", "", Json("{}"));
        if (deletedOnly)
        {
            var photo = product.AddPhoto("https://images.example.test/deleted.jpg", "deleted", null, 0);
            product.SoftDeletePhoto(photo.Id, DateTimeOffset.UtcNow);
        }
        products.Detail = product;

        Assert.Empty((await service.GetProductDetailAsync("mesa", default)).Photos);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData("Mesa Roble")]
    [InlineData("Mesa-roble")]
    [InlineData("mesa--roble")]
    [InlineData("mesa-roble-")]
    [InlineData("mesa_roble")]
    [InlineData("mé sa")]
    public async Task Invalid_detail_slug_is_rejected_before_any_repository_lookup(string? slug)
    {
        var categories = new Categories();
        var products = new Products();
        var exception = await Assert.ThrowsAsync<ValidationException>(() =>
            new CatalogService(categories, products).GetProductDetailAsync(slug!, default));

        Assert.Equal("slug", Assert.Single(exception.Errors).PropertyName);
        Assert.Equal(0, products.DetailCalls);
        Assert.Equal(0, products.Calls);
        Assert.Equal(0, categories.GetBySlugCalls);
    }

    [Theory]
    [InlineData(200, true)]
    [InlineData(201, false)]
    public async Task Detail_slug_length_boundary_is_enforced(int length, bool valid)
    {
        var (service, products, category) = Setup();
        var slug = new string('a', length);
        if (valid)
        {
            products.Detail = Product.Create(category.Id, "Mesa", slug, "", Json("{}"));
            Assert.Equal(slug, (await service.GetProductDetailAsync(slug, default)).Slug);
            Assert.Equal(1, products.DetailCalls);
        }
        else
        {
            await Assert.ThrowsAsync<ValidationException>(() => service.GetProductDetailAsync(slug, default));
            Assert.Equal(0, products.DetailCalls);
        }
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Missing_or_deleted_product_is_not_found_by_public_repository(bool deleted)
    {
        var (service, products, category) = Setup();
        if (deleted)
        {
            products.Detail = Product.Create(category.Id, "Mesa", "mesa", "", Json("{}"));
            products.Detail.SoftDelete(DateTimeOffset.UtcNow);
        }

        await Assert.ThrowsAsync<CatalogProductNotFoundException>(() => service.GetProductDetailAsync("mesa", default));
        Assert.Equal(1, products.DetailCalls);
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Categories_exclude_deleted_and_non_filterable_definitions()
    {
        var categories = new Categories();
        var first = CategoryWithFilters("sillas", "Sillas");
        var second = CategoryWithFilters("mesas", "Mesas");
        var deleted = CategoryWithFilters("retiradas", "Retiradas");
        deleted.SoftDelete(DateTimeOffset.UtcNow);
        categories.Stored.AddRange([first, second, deleted]);

        var listed = await new CatalogService(categories, new Products()).ListCategoriesAsync(CancellationToken.None);

        Assert.Equal([second.Id, first.Id], listed.Select(category => category.Id).ToArray());
        Assert.All(listed, category =>
        {
            Assert.Equal(["featured", "material", "weight"], category.Filters.Select(filter => filter.Key).ToArray());
            Assert.Equal("Number", category.Filters.Single(filter => filter.Key == "weight").DataType);
            Assert.DoesNotContain(category.Filters, filter => filter.Key == "private");
        });
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Not Canonical")]
    [InlineData("sillas-")]
    public async Task Category_is_required_and_canonical_before_lookup(string? slug)
    {
        var categories = new Categories();
        var products = new Products();
        await Assert.ThrowsAsync<ValidationException>(() =>
            new CatalogService(categories, products).ListProductsAsync(Request(slug), CancellationToken.None));
        Assert.Equal(0, categories.GetBySlugCalls);
        Assert.Equal(0, products.Calls);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Missing_or_deleted_category_is_not_found_before_product_query(bool deleted)
    {
        var categories = new Categories();
        if (deleted)
        {
            var category = CategoryWithFilters("sillas", "Sillas");
            category.SoftDelete(DateTimeOffset.UtcNow);
            categories.Stored.Add(category);
        }

        var products = new Products();
        await Assert.ThrowsAsync<CatalogCategoryNotFoundException>(() =>
            new CatalogService(categories, products).ListProductsAsync(Request("sillas"), CancellationToken.None));
        Assert.Equal(1, categories.GetBySlugCalls);
        Assert.Equal(0, products.Calls);
    }

    [Theory]
    [InlineData("unknown", "x")]
    [InlineData("private", "secret")]
    [InlineData("material", "")]
    [InlineData("Material", "oak")]
    [InlineData("material", "oak\0wood")]
    public async Task Invalid_filter_never_reaches_product_query(string key, string value)
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() => service.ListProductsAsync(
            Request("sillas", filters: [new(key, value)]), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Category_slug_respects_the_existing_length_limit()
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.ListProductsAsync(Request(new string('a', 201)), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Duplicate_filter_is_rejected()
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() => service.ListProductsAsync(
            Request("sillas", filters: [new("material", "oak"), new("material", "pine")]), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Text_filter_preserves_exact_case_and_value()
    {
        var (service, products, _) = Setup();
        await service.ListProductsAsync(Request("sillas", filters: [new("material", "Oak")]), CancellationToken.None);
        Assert.Equal("Oak", Assert.Single(products.LastQuery!.Filters).Value.GetString());
    }

    [Theory]
    [InlineData("12")]
    [InlineData("-12.5")]
    [InlineData("1e2")]
    public async Task Number_filter_is_parsed_invariantly(string value)
    {
        var (service, products, _) = Setup();
        await service.ListProductsAsync(Request("sillas", filters: [new("weight", value)]), CancellationToken.None);
        Assert.Equal(JsonValueKind.Number, Assert.Single(products.LastQuery!.Filters).Value.ValueKind);
    }

    [Theory]
    [InlineData("12,5")]
    [InlineData("01")]
    [InlineData("+1")]
    [InlineData("NaN")]
    [InlineData(" 12")]
    [InlineData("0.123456789012345678901234567890123")]
    [InlineData("1e-100")]
    [InlineData("1e100")]
    public async Task Noncanonical_number_is_rejected(string value)
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() => service.ListProductsAsync(
            Request("sillas", filters: [new("weight", value)]), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Theory]
    [InlineData("true", true)]
    [InlineData("false", false)]
    public async Task Boolean_filter_accepts_only_canonical_values(string value, bool expected)
    {
        var (service, products, _) = Setup();
        await service.ListProductsAsync(Request("sillas", filters: [new("featured", value)]), CancellationToken.None);
        Assert.Equal(expected, Assert.Single(products.LastQuery!.Filters).Value.GetBoolean());
    }

    [Theory]
    [InlineData("True")]
    [InlineData("1")]
    [InlineData("yes")]
    [InlineData("false ")]
    public async Task Noncanonical_boolean_is_rejected(string value)
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() => service.ListProductsAsync(
            Request("sillas", filters: [new("featured", value)]), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Multiple_filters_are_passed_together_and_empty_page_has_no_cursor()
    {
        var (service, products, _) = Setup();
        var page = await service.ListProductsAsync(Request("sillas", filters:
            [new("material", "oak"), new("weight", "12"), new("featured", "false")]), CancellationToken.None);
        Assert.Equal(["material", "weight", "featured"], products.LastQuery!.Filters.Select(filter => filter.Key).ToArray());
        Assert.Empty(page.Items);
        Assert.Null(page.NextCursor);
    }

    [Fact]
    public async Task Default_and_maximum_page_sizes_are_sent_to_repository()
    {
        var (service, products, _) = Setup();
        await service.ListProductsAsync(Request("sillas"), CancellationToken.None);
        Assert.Equal(12, products.LastQuery!.Limit);
        await service.ListProductsAsync(Request("sillas", limit: "24"), CancellationToken.None);
        Assert.Equal(24, products.LastQuery!.Limit);
    }

    [Theory]
    [InlineData("")]
    [InlineData("0")]
    [InlineData("25")]
    [InlineData("-1")]
    [InlineData("1.5")]
    public async Task Invalid_limit_is_rejected_before_product_query(string limit)
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.ListProductsAsync(Request("sillas", limit: limit), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-base64url!")]
    [InlineData("e30")]
    public async Task Malformed_cursor_is_rejected_before_product_query(string cursor)
    {
        var (service, products, _) = Setup();
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.ListProductsAsync(Request("sillas", cursor: cursor), CancellationToken.None));
        Assert.Equal(0, products.Calls);
    }

    [Fact]
    public async Task Cursor_is_bound_to_category_and_filter_set()
    {
        var (service, products, category) = Setup();
        var first = Product.Create(category.Id, "Mesa", "mesa", "", Json("{}"));
        products.Slice = new CatalogProductSlice([first], true);
        var initial = await service.ListProductsAsync(Request("sillas", filters: [new("material", "oak")]), CancellationToken.None);
        Assert.NotNull(initial.NextCursor);
        products.Slice = new CatalogProductSlice([], false);
        var second = await service.ListProductsAsync(Request("sillas", cursor: initial.NextCursor,
            filters: [new("material", "oak")]), CancellationToken.None);
        Assert.Equal("Mesa", products.LastQuery!.AfterName);
        Assert.Equal(first.Id, products.LastQuery.AfterId);
        Assert.Null(second.NextCursor);

        var calls = products.Calls;
        await Assert.ThrowsAsync<ValidationException>(() => service.ListProductsAsync(
            Request("sillas", cursor: initial.NextCursor, filters: [new("material", "pine")]), CancellationToken.None));
        Assert.Equal(calls, products.Calls);
    }

    [Fact]
    public async Task Cursor_accepts_reordered_filters_with_equivalent_numeric_values()
    {
        var (service, products, category) = Setup();
        products.Slice = new CatalogProductSlice([Product.Create(category.Id, "Mesa", "mesa", "", Json("{}"))], true);
        var first = await service.ListProductsAsync(Request("sillas", filters:
            [new("material", "oak"), new("weight", "12.0")]), CancellationToken.None);
        await service.ListProductsAsync(Request("sillas", cursor: first.NextCursor, filters:
            [new("weight", "1.2e1"), new("material", "oak")]), CancellationToken.None);
        Assert.Equal(2, products.Calls);
        Assert.Equal("Mesa", products.LastQuery!.AfterName);
    }

    private static (CatalogService Service, Products Products, Category Category) Setup()
    {
        var category = CategoryWithFilters("sillas", "Sillas");
        var categories = new Categories();
        categories.Stored.Add(category);
        var products = new Products();
        return (new CatalogService(categories, products), products, category);
    }

    private static Category CategoryWithFilters(string slug, string name)
    {
        var category = Category.Create(name, slug);
        category.AddAttribute("material", "Material", AttributeDataType.Text, true);
        category.AddAttribute("weight", "Weight", AttributeDataType.Number, true);
        category.AddAttribute("featured", "Featured", AttributeDataType.Boolean, true);
        category.AddAttribute("private", "Private", AttributeDataType.Text, false);
        return category;
    }

    private static CatalogProductsRequest Request(string? slug, string? limit = null, string? cursor = null,
        IReadOnlyList<CatalogRawFilter>? filters = null) =>
        new(slug, limit, cursor, filters ?? []);

    private static JsonElement Json(string raw) => JsonDocument.Parse(raw).RootElement.Clone();

    private sealed class Categories : ICategoryRepository
    {
        internal List<Category> Stored { get; } = [];
        internal int GetBySlugCalls { get; private set; }

        public Task<IReadOnlyList<Category>> ListAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Category>>(Stored.Where(category => !category.IsDeleted).ToArray());
        public Task<Category?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.SingleOrDefault(category => category.Id == id && !category.IsDeleted));
        public Task<Category?> GetBySlugAsync(string slug, CancellationToken cancellationToken)
        {
            GetBySlugCalls++;
            return Task.FromResult(Stored.SingleOrDefault(category => category.Slug == slug && !category.IsDeleted));
        }
        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task AddAsync(Category category, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task SaveChangesAsync(CancellationToken cancellationToken) => throw new NotSupportedException();
    }

    private sealed class Products : IProductRepository
    {
        internal Product? Detail { get; set; }
        internal int DetailCalls { get; private set; }
        internal string? LastDetailSlug { get; private set; }
        internal CancellationToken LastDetailCancellationToken { get; private set; }
        public Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken)
        {
            DetailCalls++;
            LastDetailSlug = slug;
            LastDetailCancellationToken = cancellationToken;
            return Task.FromResult(Detail is { IsDeleted: false } && Detail.Slug == slug ? Detail : null);
        }

        internal int Calls { get; private set; }
        internal CatalogProductQuery? LastQuery { get; private set; }
        internal CatalogProductSlice Slice { get; set; } = new([], false);
        public Task<CatalogProductSlice> ListCatalogPageAsync(CatalogProductQuery query, CancellationToken cancellationToken)
        {
            Calls++;
            LastQuery = query;
            return Task.FromResult(Slice);
        }
        public Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<TResult> ExecutePhotoMutationAsync<TResult>(Guid productId,
            Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
        public Task AddAsync(Product product, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task SaveChangesAsync(CancellationToken cancellationToken) => throw new NotSupportedException();
    }
}
