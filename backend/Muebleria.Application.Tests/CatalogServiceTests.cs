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
