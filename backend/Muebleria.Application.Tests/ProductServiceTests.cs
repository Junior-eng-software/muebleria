using System.Text.Json;
using FluentValidation;
using Muebleria.Application.Categories;
using Muebleria.Application.Catalog;
using Muebleria.Application.Products;
using Muebleria.Domain.Categories;
using Muebleria.Domain.Products;

namespace Muebleria.Application.Tests;

/// <summary>Verifies semantic product validation and use cases without EF Core.</summary>
public sealed class ProductServiceTests
{
    /// <summary>Factory accepts precisely the supported JSON primitive kinds.</summary>
    [Theory]
    [InlineData(AttributeDataType.Text, "\"oak\"", true)]
    [InlineData(AttributeDataType.Text, "12", false)]
    [InlineData(AttributeDataType.Number, "12", true)]
    [InlineData(AttributeDataType.Number, "\"12\"", false)]
    [InlineData(AttributeDataType.Boolean, "true", true)]
    [InlineData(AttributeDataType.Boolean, "\"true\"", false)]
    [InlineData(AttributeDataType.Boolean, "1", false)]
    public void Factory_matches_exact_json_types(AttributeDataType type, string json, bool expected)
    {
        Assert.Equal(expected, AttributeValidatorFactory.Create(type)(Json(json)));
    }

    /// <summary>Unsupported enum values are never silently accepted.</summary>
    [Fact]
    public void Factory_rejects_unknown_type()
    {
        Assert.Throws<NotSupportedException>(() => AttributeValidatorFactory.Create((AttributeDataType)42));
    }

    /// <summary>Unknown keys and mismatched values are rejected while omitted keys are allowed.</summary>
    [Theory]
    [InlineData("{\"material\":\"oak\",\"weight\":10,\"featured\":true}", true)]
    [InlineData("{}", true)]
    [InlineData("{\"material\":10}", false)]
    [InlineData("{\"weight\":\"10\"}", false)]
    [InlineData("{\"featured\":\"true\"}", false)]
    [InlineData("{\"unknown\":\"x\"}", false)]
    public async Task Attributes_follow_category_schema(string json, bool valid)
    {
        var categories = new Categories();
        var category = CategoryWithAttributes();
        categories.Stored.Add(category);
        var service = CreateService(categories, new Products());
        var request = CreateRequest(category.Id, json);

        if (valid)
        {
            var product = await service.CreateAsync(request, CancellationToken.None);
            Assert.Equal(category.Id, product.CategoryId);
        }
        else
        {
            await Assert.ThrowsAsync<ValidationException>(() =>
                service.CreateAsync(request, CancellationToken.None));
        }
    }

    /// <summary>Null, arrays, and nested values fail before category lookup.</summary>
    [Theory]
    [InlineData("null")]
    [InlineData("[]")]
    [InlineData("{\"material\":null}")]
    [InlineData("{\"material\":[]}")]
    [InlineData("{\"material\":{}}")]
    public async Task Non_flat_attributes_fail_structural_validation(string json)
    {
        var service = CreateService(new Categories(), new Products());
        await Assert.ThrowsAsync<ValidationException>(() =>
            service.CreateAsync(CreateRequest(Guid.NewGuid(), json), CancellationToken.None));
    }

    /// <summary>Missing and soft-deleted categories produce the same not-found contract.</summary>
    [Fact]
    public async Task Missing_or_deleted_category_is_not_found()
    {
        var categories = new Categories();
        var service = CreateService(categories, new Products());
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.CreateAsync(CreateRequest(Guid.NewGuid(), "{}"), CancellationToken.None));

        var deleted = CategoryWithAttributes();
        deleted.SoftDelete(DateTimeOffset.UtcNow);
        categories.Stored.Add(deleted);
        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.CreateAsync(CreateRequest(deleted.Id, "{}"), CancellationToken.None));
    }

    /// <summary>Changing category validates all final attributes without silently dropping any.</summary>
    [Fact]
    public async Task Changing_category_revalidates_complete_attributes()
    {
        var categories = new Categories();
        var first = CategoryWithAttributes();
        var second = Category.Create("Other");
        second.AddAttribute("material", "Material", AttributeDataType.Number, false);
        categories.Stored.AddRange([first, second]);
        var products = new Products();
        var service = CreateService(categories, products);
        var created = await service.CreateAsync(CreateRequest(first.Id, "{\"material\":\"oak\"}"), CancellationToken.None);

        await Assert.ThrowsAsync<ValidationException>(() => service.UpdateAsync(
            created.Id, UpdateRequest(second.Id, "{\"material\":\"oak\"}"), CancellationToken.None));
        await Assert.ThrowsAsync<ValidationException>(() => service.UpdateAsync(
            created.Id, UpdateRequest(second.Id, "{\"weight\":12}"), CancellationToken.None));
        Assert.Equal(first.Id, Assert.Single(products.Stored).CategoryId);
        Assert.Equal("oak", Assert.Single(products.Stored).Attributes.GetProperty("material").GetString());

        await service.UpdateAsync(created.Id, UpdateRequest(second.Id, "{\"material\":12}"), CancellationToken.None);
        Assert.Equal(second.Id, Assert.Single(products.Stored).CategoryId);
    }

    /// <summary>A slug remains reserved after the original product is soft-deleted.</summary>
    [Fact]
    public async Task Slug_is_globally_reserved_after_delete()
    {
        var categories = new Categories();
        var category = CategoryWithAttributes();
        categories.Stored.Add(category);
        var service = CreateService(categories, new Products());
        var created = await service.CreateAsync(CreateRequest(category.Id, "{}"), CancellationToken.None);
        await service.DeleteAsync(created.Id, CancellationToken.None);

        await Assert.ThrowsAsync<ProductConflictException>(() =>
            service.CreateAsync(CreateRequest(category.Id, "{}"), CancellationToken.None));
        Assert.Empty(await service.ListAsync(category.Id, CancellationToken.None));
    }

    /// <summary>An empty category identifier fails before any product list query.</summary>
    [Fact]
    public async Task List_requires_non_empty_category_before_repository_use()
    {
        var categories = new Categories();
        var products = new Products();
        var service = CreateService(categories, products);

        var exception = await Assert.ThrowsAsync<ValidationException>(() =>
            service.ListAsync(Guid.Empty, CancellationToken.None));

        Assert.Contains(exception.Errors, error => error.PropertyName == "CategoryId");
        Assert.Equal(0, categories.GetCalls);
        Assert.Equal(0, products.ListCalls);
    }

    /// <summary>Missing and deleted categories cannot reach the product list query.</summary>
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task List_rejects_missing_or_deleted_category_before_product_query(bool deleted)
    {
        var categories = new Categories();
        var category = CategoryWithAttributes();
        if (deleted)
        {
            category.SoftDelete(DateTimeOffset.UtcNow);
            categories.Stored.Add(category);
        }

        var products = new Products();
        products.Stored.Add(Product.Create(category.Id, "Mesa", "mesa", "", Json("{}")));
        var service = CreateService(categories, products);

        await Assert.ThrowsAsync<ProductResourceNotFoundException>(() =>
            service.ListAsync(category.Id, CancellationToken.None));

        Assert.Equal(0, products.ListCalls);
    }

    /// <summary>The required category is passed to persistence and other/deleted products are excluded.</summary>
    [Fact]
    public async Task List_returns_only_active_products_from_selected_category()
    {
        var categories = new Categories();
        var selected = CategoryWithAttributes();
        var other = Category.Create("Other");
        categories.Stored.AddRange([selected, other]);
        var products = new Products();
        var active = Product.Create(selected.Id, "Mesa", "mesa", "", Json("{}"));
        var deleted = Product.Create(selected.Id, "Retirado", "retirado", "", Json("{}"));
        deleted.SoftDelete(DateTimeOffset.UtcNow);
        products.Stored.AddRange([
            active, deleted, Product.Create(other.Id, "Silla", "silla", "", Json("{}"))]);

        var listed = await CreateService(categories, products).ListAsync(selected.Id, CancellationToken.None);

        Assert.Equal(active.Id, Assert.Single(listed).Id);
        Assert.Equal(selected.Id, products.LastListedCategoryId);
        Assert.Equal(1, products.ListCalls);
    }

    /// <summary>A valid category with no active products returns a successful empty collection.</summary>
    [Fact]
    public async Task List_of_valid_empty_category_returns_empty_collection()
    {
        var categories = new Categories();
        var category = CategoryWithAttributes();
        categories.Stored.Add(category);
        var products = new Products();

        Assert.Empty(await CreateService(categories, products).ListAsync(category.Id, CancellationToken.None));
        Assert.Equal(category.Id, products.LastListedCategoryId);
    }

    private static Category CategoryWithAttributes()
    {
        var category = Category.Create("Furniture");
        category.AddAttribute("material", "Material", AttributeDataType.Text, true);
        category.AddAttribute("weight", "Weight", AttributeDataType.Number, false);
        category.AddAttribute("featured", "Featured", AttributeDataType.Boolean, false);
        return category;
    }

    private static CreateProductRequest CreateRequest(Guid categoryId, string json) =>
        new(categoryId, "Mesa", "mesa", "Plain text", Json(json));

    private static UpdateProductRequest UpdateRequest(Guid categoryId, string json) =>
        new(categoryId, "Mesa", "mesa", "Plain text", Json(json));

    private static JsonElement Json(string json) => JsonDocument.Parse(json).RootElement.Clone();

    private static ProductService CreateService(Categories categories, Products products) =>
        new(products, categories, new ProductAttributeValidation(categories),
            new CreateProductRequestValidator(), new UpdateProductRequestValidator(), TimeProvider.System);

    private sealed class Categories : ICategoryRepository
    {
        internal List<Category> Stored { get; } = [];
        internal int GetCalls { get; private set; }

        public Task<IReadOnlyList<Category>> ListAsync(CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Category>>(Stored.Where(category => !category.IsDeleted).ToArray());

        public Task<Category?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            GetCalls++;
            return Task.FromResult(Stored.SingleOrDefault(category => category.Id == id && !category.IsDeleted));
        }

        public Task<Category?> GetBySlugAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.SingleOrDefault(category => category.Slug == slug && !category.IsDeleted));

        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.Any(category => category.Id != excludedId && category.Slug == slug));

        public Task AddAsync(Category category, CancellationToken cancellationToken)
        {
            Stored.Add(category);
            return Task.CompletedTask;
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }

    private sealed class Products : IProductRepository
    {
        public Task<Product?> GetCatalogDetailBySlugAsync(string slug, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        internal List<Product> Stored { get; } = [];
        internal int ListCalls { get; private set; }
        internal Guid? LastListedCategoryId { get; private set; }

        public Task<IReadOnlyList<Product>> ListByCategoryAsync(Guid categoryId, CancellationToken cancellationToken)
        {
            ListCalls++;
            LastListedCategoryId = categoryId;
            return Task.FromResult<IReadOnlyList<Product>>(
                Stored.Where(product => !product.IsDeleted && product.CategoryId == categoryId).ToArray());
        }

        public Task<CatalogProductSlice> ListCatalogPageAsync(CatalogProductQuery query, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<Product?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.SingleOrDefault(product => product.Id == id && !product.IsDeleted));

        public Task<Product?> GetWithPhotosAsync(Guid id, CancellationToken cancellationToken) =>
            GetByIdAsync(id, cancellationToken);

        public Task<ProductPhoto?> FindPhotoByPublicIdAsync(string publicId, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.SelectMany(product => product.Photos)
                .SingleOrDefault(photo => photo.PublicId == publicId));

        public Task<TResult> ExecutePhotoMutationAsync<TResult>(
            Guid productId, Func<CancellationToken, Task<TResult>> operation, CancellationToken cancellationToken) =>
            operation(cancellationToken);

        public Task<bool> SlugExistsAsync(Guid? excludedId, string slug, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.Any(product => product.Id != excludedId && product.Slug == slug));

        public Task<bool> ActiveUsesAttributeKeyAsync(Guid categoryId, string key, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.Any(product => !product.IsDeleted && product.CategoryId == categoryId &&
                product.Attributes.TryGetProperty(key, out _)));

        public Task<bool> ActiveExistsByCategoryAsync(Guid categoryId, CancellationToken cancellationToken) =>
            Task.FromResult(Stored.Any(product => !product.IsDeleted && product.CategoryId == categoryId));

        public Task AddAsync(Product product, CancellationToken cancellationToken)
        {
            Stored.Add(product);
            return Task.CompletedTask;
        }

        public Task SaveChangesAsync(CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
